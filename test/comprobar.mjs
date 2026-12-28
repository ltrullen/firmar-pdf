// Comprobación automática: la página carga, los menús abren,
// los botones principales existen y el aviso de móvil está en su sitio.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const servidor = createServer(async (req, res) => {
  const ruta = normalize(join(process.cwd(), req.url.split('?')[0] === '/' ? 'index.html' : req.url.split('?')[0]));
  try {
    const datos = await readFile(ruta);
    res.writeHead(200, { 'content-type': tipos[extname(ruta)] || 'application/octet-stream' });
    res.end(datos);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => servidor.listen(0, r));
const puerto = servidor.address().port;
const navegador = await chromium.launch();
const errores = [];
const pagina = await navegador.newPage({ viewport: { width: 1280, height: 900 } });
pagina.on('pageerror', (e) => errores.push(String(e)));
await pagina.goto(`http://127.0.0.1:${puerto}/`);
await pagina.getByText('Mi firma').first().click();
await pagina.getByText('Añadir una firma').waitFor();
await pagina.getByText('Certificado').first().click();
await pagina.getByRole('button', { name: 'Firmar con certificado' }).waitFor();
const avisoOculto = await pagina.locator('.mobile-notice').isHidden();
if (!avisoOculto) throw new Error('El aviso de móvil se ve en escritorio');
await pagina.setViewportSize({ width: 390, height: 844 });
const avisoVisible = await pagina.locator('.mobile-notice').isVisible();
if (!avisoVisible) throw new Error('El aviso de móvil no se ve en pantalla pequeña');
if (errores.length) throw new Error(`Errores en la página: ${errores.join('; ')}`);
await navegador.close();
servidor.close();
console.log('firmar-pdf: comprobación correcta');
