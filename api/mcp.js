// L'adresse /mcp (voir src/adresse.js et serveur/mcp.js)
import { creerGestionnaire } from '../serveur/mcp.js';

export default { fetch: creerGestionnaire() };
