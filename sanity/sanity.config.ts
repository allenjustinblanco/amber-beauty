/**
 * Sanity Studio configuration (optional — initialize in a separate folder
 * with `npm create sanity@latest` and copy `sanity/schemas` in).
 */
import { schemaTypes } from './schemas';

export default {
  name: 'amber-beauty-crm',
  title: 'Amber Denise Beauty and Artistry CRM',
  projectId: process.env.SANITY_PROJECT_ID || 'REPLACE_WITH_PROJECT_ID',
  dataset: process.env.SANITY_DATASET || 'production',
  schema: {
    types: schemaTypes,
  },
};
