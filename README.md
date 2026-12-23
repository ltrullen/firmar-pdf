# firmar-pdf

Servicio público, gratuito y libre para firmar archivos PDF:

- con varias firmas de tampón guardadas en el navegador;
- con firma digital mediante el certificado instalado, usando AutoFirma en España.

Sin cuentas, sin suscripciones y sin subir los documentos a un servidor. Todo ocurre en el ordenador de la persona usuaria.

## Usarla

La aplicación está publicada en:

<https://ltrullen.github.io/firmar-pdf/>

También puede servirse la carpeta del proyecto con cualquier servidor web estático local. No se recomienda abrir `index.html` directamente como fichero, porque el navegador puede impedir cargar algunos componentes y AutoFirma espera una página web.

### Firmar con tampón

1. **Abrir**: elige el PDF que quieres firmar, o arrástralo a la zona del documento.
2. **Tampón**: añade una imagen PNG o JPG de tu firma escaneada y ponle un nombre; si tiene fondo blanco, la aplicación lo quita y recorta los márgenes. Puedes guardar varias firmas; quedan guardadas solo en ese navegador y ese ordenador.
3. Haz clic en el documento donde quieras colocar la firma elegida. Puedes arrastrarla, ajustar su tamaño con **Tamaño**, duplicarla o quitarla con **Quitar**.
4. **Aceptar**: fija la firma en su sitio. También vale pulsar Intro.
5. **Descargar**: baja el PDF con tus firmas de tampón ya colocadas.

Las firmas guardadas se pueden exportar e importar desde el menú **Tampón**, como copia de seguridad o para llevarlas a otro ordenador o navegador. Esa copia contiene las imágenes de tus firmas: guárdala en un sitio seguro.

La firma de tampón es una imagen colocada en el documento. No es una firma electrónica con certificado.

### Firmar con certificado

Para la firma digital necesitas AutoFirma instalado, preferiblemente la versión 1.9 o posterior. Se puede descargar desde el portal oficial de Firma Electrónica: <https://firmaelectronica.gob.es/descargas>

1. Abre el PDF que quieres firmar. Si no abres ninguno, se firmará un documento de prueba incluido en la página.
2. Pulsa **Certificado** y después **Firmar con certificado**.
3. Elige tu certificado en la ventana de AutoFirma e introduce tu PIN o contraseña allí, nunca en esta página.
4. Descarga el PDF firmado.

La firma digital **no se ve en la vista previa** hasta que la colocas: por defecto aparecerá al final de la última página del PDF firmado, o donde pongas su recuadro con **Colocar la firma digital** dentro del menú **Certificado**. Si has colocado firmas de tampón, se incluirán en el documento antes de sellarlo con el certificado.

La página no configura servidores intermedios de AutoFirma: la comunicación entre la página y AutoFirma se produce localmente en tu ordenador, y tu certificado y tu clave privada nunca salen de él ni pasan por esta aplicación.

Si tu lector de PDF muestra un aviso amarillo con una firma que debería ser válida, puede que su copia local de la lista de confianza europea esté desactualizada. Actualízala en las preferencias del lector, en el apartado de listas o identidades de confianza, y vuelve a abrir el documento.

## Estado

Primera versión, probada en Windows con Chrome y AutoFirma 1.9:

- La firma con certificado produce un PDF en formato PAdES que el servicio oficial de validación VALIDe reconoce como válido.
- El documento firmado se abre correctamente en el lector de PDF habitual cuando su lista de confianza europea está actualizada.
- La firma de tampón permite guardar varias firmas, colocarlas en cualquier página, ajustar su tamaño y descargar el resultado.

Todavía es una primera versión. Mejoras previstas:

- Firma a largo plazo (PAdES-LT): cadena completa de certificados, información de revocación y sello de tiempo dentro del propio PDF.
- Decidir la licencia del código propio antes de anunciar una primera versión pública.

## Principios

- Firmar un PDF y nada más.
- Las dos formas de firmar, tampón y certificado, bien a la vista y en orden de flujo.
- Varias firmas de tampón guardadas localmente en el navegador, con copia exportable.
- El certificado y su clave privada nunca salen del ordenador ni pasan por esta aplicación.
- Los documentos no se suben a ningún servidor.
- Código abierto para que cualquiera pueda comprobar lo anterior.
- Sin gasto para la persona usuaria y sin compromiso elevado para quien lo mantiene.
- Mensajes claros y sin asustar: distinguir siempre entre «el documento ha cambiado», «no conozco a quien emitió el certificado» y «la hora no está sellada por una autoridad». Nada de avisos alarmantes cuando el documento está íntegro.

## Componentes

La aplicación es una página web estática, sin paso de compilación:

- `index.html`, `styles.css` y `app.js`: la aplicación.
- `vendor/autoscript.js`: cliente oficial que invoca AutoFirma en el ordenador de la persona usuaria.
- `vendor/pdf.min.mjs` y `vendor/pdf.worker.min.mjs`: PDF.js, para mostrar el documento.
- `vendor/pdf-lib.min.js`: pdf-lib, para colocar las firmas de tampón y generar el PDF resultante.

Los componentes de terceros se incluyen sin modificar, con sus licencias y huellas SHA-256 registradas en `THIRD_PARTY.md`.

## Licencia

La licencia del código propio se decidirá antes de la primera versión pública. Los componentes de terceros conservan sus propias licencias; véase `THIRD_PARTY.md`.
