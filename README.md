# firmar-pdf

Aplicación web libre y pro bono para firmar archivos PDF:

- con varias firmas escaneadas guardadas en el navegador;
- con firma digital mediante el certificado instalado, usando AutoFirma en España.

Sin cuentas, sin suscripciones y sin subir los documentos a un servidor.

## Estado

Proyecto en su primera prueba técnica.

La prueba actual comprueba una sola cosa: que una página web puede entregar un PDF a AutoFirma en el ordenador de la persona usuaria, que AutoFirma lo firme con su certificado en formato PAdES y que el PDF firmado vuelva a la página para descargarlo.

Todavía no es el editor completo ni una aplicación terminada.

## Probarla

Necesitas AutoFirma instalado, preferiblemente la versión 1.9 o posterior.

Cuando GitHub Pages esté activado para la rama `main`, la prueba estará en:

<https://ltrullen.github.io/firmar-pdf/>

También puede servirse la carpeta del proyecto con cualquier servidor web estático local. No se recomienda abrir `index.html` directamente como fichero, porque el navegador puede impedir cargar el documento de prueba y AutoFirma espera una página web.

La prueba no configura servidores intermedios de AutoFirma. La comunicación entre la página y AutoFirma debe producirse localmente en el ordenador de la persona usuaria.

## Principios

- Firmar un PDF y nada más.
- Las dos formas de firmar, escaneada y digital, bien a la vista.
- Varias firmas escaneadas guardadas localmente en el navegador.
- El certificado y su clave privada nunca salen del ordenador ni pasan por esta aplicación.
- Código abierto para que cualquiera pueda comprobar lo anterior.
- Sin gasto para la persona usuaria y sin compromiso elevado para quien lo mantiene.

## Licencia

La licencia del código propio se decidirá antes de la primera versión pública. Los componentes de terceros conservan sus propias licencias; véase `THIRD_PARTY.md`.
