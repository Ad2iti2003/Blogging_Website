import serverless from 'serverless-http';
import { app } from '../../backend/src/app.js';

const serverlessHandler = serverless(app);

export const handler = async (event, context) => {
  // Let AWS Lambda / Netlify return immediately even with pooled connections
  context.callbackWaitsForEmptyEventLoop = false;
  return serverlessHandler(event, context);
};
