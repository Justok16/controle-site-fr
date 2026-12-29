// https://controle-site-fr.vercel.app/mcp : voir serveur/mcp.js
import { creerGestionnaire } from '../serveur/mcp.js';

export default { fetch: creerGestionnaire() };
