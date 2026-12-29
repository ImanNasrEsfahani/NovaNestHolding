/** Persian is currently published only for these affiliate profiles and forms. */
export const persianAffiliateSlugs = new Set(['sama-owj-middle-east', 'gohar-afarinan-farda', 'iran-job']);

export function isPublicPersianAffiliatePath(pathname: string): boolean {
  const match = /^\/fa\/affiliate\/([^/]+)(?:\/apply)?\/?$/.exec(pathname);
  return Boolean(match && persianAffiliateSlugs.has(match[1]));
}
