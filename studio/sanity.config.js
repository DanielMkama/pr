import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { visionTool } from '@sanity/vision';
import { schemaTypes } from './schemaTypes';
import { structure, templates } from './structure';

export default defineConfig({
  name: 'default',
  title: 'Daniel Mkama Photography',

  projectId: 'vfppkkyz',
  dataset: 'production',

  plugins: [structureTool({ structure }), visionTool()],

  schema: {
    types: schemaTypes,
    templates: (prev) => [...prev, ...templates],
  },
});
