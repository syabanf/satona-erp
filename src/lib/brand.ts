/** The product name shown in the browser tab, login, OS view, tutorial and print footers; the platform configuration may rename it. */
export let APP_NAME = 'Red Manufacturing'

export function setBrand(product: string) {
  APP_NAME = product
  if (typeof document !== 'undefined') document.title = APP_NAME
}
