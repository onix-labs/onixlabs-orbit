import { OllamaInstallation } from '@shared/ai/ollama-installation';
import type { OllamaModel } from '@shared/ai/ollama-model';
import type { OllamaStatus } from '@shared/ai/ollama-status';
import { OllamaTask } from '@shared/ai/ollama-task';
import { redactSecrets } from '@shared/redaction/redact-secrets';

import type { AppLogger } from '../../logging/app-logger';
import type { AiNotifier } from '../ai-notifier';
import type { Clock } from '../time/clock';
import { wait } from '../time/wait';
import type { OllamaClient } from './ollama-client';
import type { OllamaInstaller } from './ollama-installer';

const probeTimeoutMs: number = 2000;
const startWaitMs: number = 15000;

/**
 * Ollama for the settings page: its status, installing Orbit's pinned copy, and downloading and
 * deleting models. Installs and downloads run in the background and report progress as events,
 * because they can take many minutes.
 */
export class OllamaService {
  private installing: boolean = false;
  private readonly pulling: Set<string> = new Set<string>();

  public constructor(
    private readonly client: OllamaClient,
    private readonly installer: OllamaInstaller,
    private readonly notifier: AiNotifier,
    private readonly clock: Clock,
    private readonly logger: AppLogger,
  ) {}

  public async status(): Promise<OllamaStatus> {
    const version: string | undefined = await this.client.version(AbortSignal.timeout(probeTimeoutMs));
    let models: ReadonlyArray<OllamaModel> = [];
    if (version !== undefined) {
      try {
        models = await this.client.listModels(AbortSignal.timeout(probeTimeoutMs * 5));
      } catch (error: unknown) {
        this.logger.warn('ai', 'Ollama answered but its models could not be listed.', error);
      }
    }
    const installation: OllamaInstallation = await this.installer.detect();
    return {
      running: version !== undefined,
      version,
      baseUrl: this.client.baseUrl,
      installation,
      canInstall: installation === OllamaInstallation.Absent && this.installer.canInstall(),
      models,
    };
  }

  /**
   * Installs the pinned copy if there is no Ollama, then starts the server if none is running.
   * @returns Returns the status as it stands when the work has begun.
   */
  public async install(): Promise<OllamaStatus> {
    if (!this.installing) {
      this.installing = true;
      void this.runInstall();
    }
    return this.status();
  }

  public async pull(model: string): Promise<OllamaStatus> {
    if (!this.pulling.has(model)) {
      this.pulling.add(model);
      void this.runPull(model);
    }
    return this.status();
  }

  public async delete(model: string): Promise<OllamaStatus> {
    await this.client.delete(model, AbortSignal.timeout(30000));
    return this.status();
  }

  public async stop(): Promise<void> {
    await this.installer.stop();
  }

  private async runInstall(): Promise<void> {
    try {
      if ((await this.installer.detect()) === OllamaInstallation.Absent) {
        await this.installer.install((stage: string, completed: number, total: number): void => {
          this.progress(OllamaTask.Install, undefined, stage, completed, total);
        });
      }
      if ((await this.client.version(AbortSignal.timeout(probeTimeoutMs))) === undefined) {
        this.progress(OllamaTask.Install, undefined, 'Starting Ollama', 0, 0);
        await this.installer.start();
        await this.waitUntilRunning();
      }
      this.finish(OllamaTask.Install, undefined, undefined);
    } catch (error: unknown) {
      this.logger.error('ai', 'Ollama could not be installed.', error);
      this.finish(OllamaTask.Install, undefined, this.messageOf(error));
    } finally {
      this.installing = false;
    }
  }

  private async runPull(model: string): Promise<void> {
    try {
      for await (const progress of this.client.pull(model, AbortSignal.timeout(6 * 60 * 60 * 1000))) {
        this.progress(OllamaTask.Pull, model, progress.status, progress.completed, progress.total);
      }
      this.finish(OllamaTask.Pull, model, undefined);
    } catch (error: unknown) {
      this.logger.warn('ai', `Ollama could not download ${model}.`, error);
      this.finish(OllamaTask.Pull, model, this.messageOf(error));
    } finally {
      this.pulling.delete(model);
    }
  }

  private async waitUntilRunning(): Promise<void> {
    const deadline: number = this.clock.now().getTime() + startWaitMs;
    while (this.clock.now().getTime() < deadline) {
      if ((await this.client.version(AbortSignal.timeout(probeTimeoutMs))) !== undefined) {
        return;
      }
      await wait(this.clock, 500);
    }
    throw new Error('Ollama was started but did not answer.');
  }

  private progress(
    task: OllamaTask,
    model: string | undefined,
    status: string,
    completed: number,
    total: number,
  ): void {
    this.notifier.ollamaProgress({ task, model, status, completed, total, done: false, error: undefined });
  }

  private finish(task: OllamaTask, model: string | undefined, error: string | undefined): void {
    this.notifier.ollamaProgress({
      task,
      model,
      status: error === undefined ? 'Done' : 'Failed',
      completed: 0,
      total: 0,
      done: true,
      error,
    });
  }

  private messageOf(error: unknown): string {
    return redactSecrets(error instanceof Error ? error.message : 'Something went wrong.');
  }
}
