import type { ModelPriceInfo } from '@shared/ai/model-price-info';
import { ModelPriceSource } from '@shared/ai/model-price-source';
import type { SetModelPriceRequest } from '@shared/ai/set-model-price-request';
import * as z from 'zod';
import type { ZodType } from 'zod';

import type { Database } from '../../storage/database';
import type { SqliteRow } from '../../storage/sqlite-row';
import { findListedPrice } from '../catalogue/find-listed-price';
import type { ListedModelPrice } from '../catalogue/listed-model-price';
import type { ModelPrice } from './model-price';

interface UserPriceRow {
  readonly model: string;
  readonly inputPerMillion: number;
  readonly outputPerMillion: number;
}

const rowSchema: ZodType<UserPriceRow> = z.object({
  model: z.string(),
  inputPerMillion: z.number(),
  outputPerMillion: z.number(),
});

/**
 * What models cost: the price the user entered for one, otherwise Orbit's price list. Models that
 * run on this computer cost nothing; anything else not known is "price unknown", never a guess.
 */
export class ModelPriceBook {
  public constructor(private readonly database: Database) {}

  /**
   * The price to count a call at.
   * @param model The model's name.
   * @returns Returns the price, or `undefined` when it is not known.
   */
  public async priceOf(model: string): Promise<ModelPrice | undefined> {
    const user: UserPriceRow | undefined = (await this.userPrices()).get(model);
    return user === undefined
      ? findListedPrice(model)?.price
      : { inputPerMillion: user.inputPerMillion, outputPerMillion: user.outputPerMillion };
  }

  /**
   * What each model costs, for showing.
   * @param models The models, each once.
   * @param localModels The ones that run on this computer.
   * @returns Returns a price, or "price unknown", for every model, and for every model the user priced.
   */
  public async describe(
    models: ReadonlyArray<string>,
    localModels: ReadonlySet<string>,
  ): Promise<ReadonlyArray<ModelPriceInfo>> {
    const user: ReadonlyMap<string, UserPriceRow> = await this.userPrices();
    const names: ReadonlyArray<string> = [...new Set<string>([...models, ...user.keys()])].sort();
    return names.map((model: string): ModelPriceInfo => this.info(model, user.get(model), localModels.has(model)));
  }

  public async set(request: SetModelPriceRequest): Promise<void> {
    if (request.inputPerMillion === undefined || request.outputPerMillion === undefined) {
      await this.database.transaction([
        { sql: 'DELETE FROM ai_model_prices WHERE model = ?', parameters: [request.model] },
      ]);
      return;
    }
    await this.database.transaction([
      {
        sql: `INSERT INTO ai_model_prices (model, input_per_million, output_per_million) VALUES (?, ?, ?)
              ON CONFLICT (model) DO UPDATE SET input_per_million = excluded.input_per_million,
                output_per_million = excluded.output_per_million`,
        parameters: [request.model, request.inputPerMillion, request.outputPerMillion],
      },
    ]);
  }

  private info(model: string, user: UserPriceRow | undefined, isLocal: boolean): ModelPriceInfo {
    if (user !== undefined) {
      return {
        model,
        inputPerMillion: user.inputPerMillion,
        outputPerMillion: user.outputPerMillion,
        source: ModelPriceSource.User,
        checkedOn: undefined,
      };
    }
    if (isLocal) {
      return { model, inputPerMillion: 0, outputPerMillion: 0, source: ModelPriceSource.Local, checkedOn: undefined };
    }
    const listed: ListedModelPrice | undefined = findListedPrice(model);
    return listed?.price === undefined
      ? {
          model,
          inputPerMillion: undefined,
          outputPerMillion: undefined,
          source: ModelPriceSource.Unknown,
          checkedOn: undefined,
        }
      : {
          model,
          inputPerMillion: listed.price.inputPerMillion,
          outputPerMillion: listed.price.outputPerMillion,
          source: ModelPriceSource.Listed,
          checkedOn: listed.checkedOn,
        };
  }

  private async userPrices(): Promise<ReadonlyMap<string, UserPriceRow>> {
    const rows: ReadonlyArray<SqliteRow> = await this.database.query(
      `SELECT model, input_per_million AS inputPerMillion, output_per_million AS outputPerMillion
       FROM ai_model_prices`,
      [],
    );
    return new Map<string, UserPriceRow>(
      rows.map((row: SqliteRow): [string, UserPriceRow] => {
        const parsed: UserPriceRow = rowSchema.parse(row);
        return [parsed.model, parsed];
      }),
    );
  }
}
