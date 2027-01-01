/**
 * Name of the Netlify Blobs store a build uses. Stores belong to the whole Netlify site, so previews need a name of
 * their own or they would read and change the live school's data. Netlify sets CONTEXT, REVIEW_ID and BRANCH during builds.
 */
export function storeName({ CONTEXT, REVIEW_ID, BRANCH } = {}) {
  if (!CONTEXT || CONTEXT === 'production') return 'school-erp';
  const id = (CONTEXT === 'deploy-preview' && REVIEW_ID) || BRANCH || 'shared';
  return `school-erp-${CONTEXT}-${id}`.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 60);
}
