// Every outside address the page links to. The docs are HTTP only for now: when they get a
// certificate, change DOCS and nothing else.
export const DOCS = "http://docs.aduana.dev"
export const GITHUB = "https://github.com/aduana-dev/aduana"

export const docs = (path = "") => `${DOCS}/${path}`
