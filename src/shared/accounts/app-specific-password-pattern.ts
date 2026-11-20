/**
 * The shape of an Apple app-specific password: four groups of four letters, as Apple shows it
 * (`abcd-efgh-ijkl-mnop`), with or without the dashes. An Apple Account's own password never has
 * this shape, so it is refused before it leaves the window.
 */
export const appSpecificPasswordPattern: RegExp = /^[a-z]{4}-?[a-z]{4}-?[a-z]{4}-?[a-z]{4}$/i;
