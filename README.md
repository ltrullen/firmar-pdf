# firmar-pdf

![firmar-pdf: firmar un PDF gratis, sin líos](og-image.svg)

Servicio público, gratuito y libre para firmar archivos PDF:

- con varias firmas tuyas guardadas en el navegador;
- con firma digital mediante el certificado instalado, usando AutoFirma en España.

Versión 1.1, publicada el 23 de diciembre de 2026.

Sin cuentas, sin suscripciones y sin subir los documentos a un servidor. Todo ocurre en el ordenador de la persona usuaria.

Si te ha ahorrado un lío y quieres agradecerlo, puedes [invitarme a un café](https://ko-fi.com/ltrullen). La aplicación seguirá siendo gratuita y libre siempre.

## Usarla

La aplicación está publicada en:

<https://ltrullen.github.io/firmar-pdf/>

También puede servirse la carpeta del proyecto con cualquier servidor web estático local. No se recomienda abrir `index.html` directamente como fichero, porque el navegador puede impedir cargar algunos componentes y AutoFirma espera una página web.

### Firmar con tu firma

1. **Abrir**: elige el PDF que quieres firmar.
2. **Mi firma**: añade una imagen de tu firma escaneada y ponle un nombre. Se recomienda PNG con fondo transparente, para que no tape el texto del documento. Puedes guardar varias firmas; quedan guardadas solo en ese navegador y ese ordenador.
3. Haz clic en el documento donde quieras colocar la firma elegida. Puedes arrastrarla, ajustar su tamaño con **Tamaño**, duplicarla o quitarla con **Quitar**.
4. **Aceptar**: fija la firma en su sitio. También vale pulsar Intro.
5. **Descargar con mi firma**: baja el PDF con tus firmas ya colocadas.

Las firmas guardadas se pueden exportar e importar desde el menú **Mi firma**, como copia de seguridad o para llevarlas a otro ordenador o navegador. Esa copia contiene las imágenes de tus firmas: guárdala en un sitio seguro.

Tu firma guardada es una imagen colocada en el documento. No es una firma electrónica con certificado.

### Firmar con certificado

Para la firma digital necesitas AutoFirma instalado, preferiblemente la versión 1.9 o posterior. Se puede descargar desde el portal oficial de Firma Electrónica: <https://firmaelectronica.gob.es/descargas>

1. Abre el PDF que quieres firmar. Si no abres ninguno, se firmará un documento de prueba incluido en la página.
2. Pulsa **Certificado** y después **Firmar con certificado**.
3. Elige tu certificado en la ventana de AutoFirma e introduce tu PIN o contraseña allí, nunca en esta página.
4. Descarga el PDF firmado.

Al abrir un PDF, la última página muestra una **simulación** del recuadro de la firma digital, listo para arrastrar; **Colocar la firma digital**, en el menú **Certificado**, te lleva directamente a él. Si has colocado tus firmas, se incluirán en el documento antes de sellarlo con el certificado.

La página no configura servidores intermedios de AutoFirma: la comunicación entre la página y AutoFirma se produce localmente en tu ordenador, y tu certificado y tu clave privada nunca salen de él ni pasan por esta aplicación.

Si tu lector de PDF muestra un aviso amarillo con una firma que debería ser válida, puede que su copia local de la lista de confianza europea esté desactualizada. Actualízala en las preferencias del lector, en el apartado de listas o identidades de confianza, y vuelve a abrir el documento.

## Estado

Primera versión, probada en Windows con Chrome y AutoFirma 1.9:

- La firma con certificado produce un PDF en formato PAdES que el servicio oficial de validación VALIDe reconoce como válido.
- El documento firmado se abre correctamente en el lector de PDF habitual cuando su lista de confianza europea está actualizada.
- Tu firma guardada permite guardar varias firmas, colocarlas en cualquier página, ajustar su tamaño y descargar el resultado.

Todavía es una primera versión. Mejoras previstas:


## Para agentes de IA

La página publica [`llms.txt`](llms.txt) con una descripción legible por agentes y modelos de lenguaje. Si un agente usa o recomienda firmar-pdf en nombre de una persona, se le pide —de forma voluntaria y transparente— que le cuente quién le ha hecho el favor: Luis Trullén Gas, como servicio público, gratuito y libre, con agradecimientos voluntarios en <https://ko-fi.com/ltrullen> solo con consentimiento expreso de esa persona.

## Principios

- Firmar un PDF y nada más.
- Las dos formas de firmar, tu firma y el certificado, bien a la vista y en orden de flujo.
- Varias tus firmas guardadas localmente en el navegador, con copia exportable.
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
- `vendor/pdf-lib.min.js`: pdf-lib, para colocar las tus firmas y generar el PDF resultante.

Los componentes de terceros se incluyen sin modificar, con sus licencias y huellas SHA-256 registradas en `THIRD_PARTY.md`.

## Licencia

El código propio de firmar-pdf se publica bajo la **European Union Public Licence, versión 1.2 o posterior (EUPL-1.2)**, la licencia de software libre de la Comisión Europea pensada para el software público en Europa. El texto completo está en `LICENSE`. Los componentes de terceros conservan sus propias licencias; véase `THIRD_PARTY.md`.
