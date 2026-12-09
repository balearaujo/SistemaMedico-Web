import env from 'env-var';

const port = env.get('PORT').default(3000).asPortNumber();

export { port };