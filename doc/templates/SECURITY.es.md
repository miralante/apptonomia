# Política de seguridad

{{DISPLAY_NAME}} es un sitio estático que se ejecuta por completo en el
navegador. No tiene backend, ni base de datos, ni cuentas, ni telemetría, ni
llamadas de runtime a terceros, así que su superficie de ataque es
esencialmente el sandbox del navegador en su propio origen.

{{SUITE_SPECIFIC_THREAT_MODEL_ES}}

## Versiones soportadas

Solo se soporta la última versión desplegada desde la rama
`{{DEFAULT_BRANCH}}`. Las versiones anteriores no se parchean.

Las PWAs instaladas solo reciben un cambio cuando se incrementa la `VERSION`
del service worker en `sw.js`, así que cada corrección de seguridad va con
ese incremento.

## Cómo reportar una vulnerabilidad

Repórtala de forma privada a través de
[GitHub Security Advisories](https://github.com/{{GIT_ORG}}/{{REPO}}/security/advisories/new).
Si no puedes usarlo, escribe a `{{SUPPORT_EMAIL}}`.

Por favor, incluye:

- Una descripción y los pasos para reproducirla.
- El impacto observado o esperado.
- El SHA de commit o la etiqueta afectada.

No abras un issue público ni publiques pruebas de concepto antes de que el
reporte se haya gestionado.

## Respuesta

Este es un proyecto de bajo mantenimiento, así que no nos comprometemos a
plazos fijos de respuesta ni de corrección. Revisamos los reportes según
podemos, corregimos las incidencias confirmadas lo antes posible y mantenemos
informada a la persona que reporta cuando hay novedades.

## Fuera de alcance

- Vulnerabilidades en el navegador o el sistema operativo de la persona
  usuaria: repórtalas al fabricante.
- Vulnerabilidades en la plataforma de Cloudflare: repórtalas a Cloudflare.
- Auto-XSS: una persona pegando código malicioso en su propia consola del
  navegador.
