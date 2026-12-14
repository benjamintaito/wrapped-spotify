# Contribuir

Es un proyecto pequeño, así que el proceso es simple.

## Cómo empezar

1. Haz un fork y clona el repositorio.
2. Sigue la sección **Puesta en marcha** del [README](README.md). Necesitas tu propia app de Spotify para desarrollo.
3. Crea una rama descriptiva: `git checkout -b fix/nombre-del-fix`.

## Antes de abrir un PR

Estos cuatro comandos son los mismos que corre el CI y deben pasar sin errores:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Además:

- Mantén el estilo del código existente: TypeScript estricto, componentes de servidor por defecto, interfaz en español.
- Las llamadas a la API de Spotify van en `lib/spotify.ts`, sin cachear datos de usuario.
- El access token de Spotify no sale del servidor. Se obtiene con `getAccessToken()` de `lib/auth.ts`; no lo agregues a la sesión pública ni a una respuesta.
- La lógica que no depende de React ni de Next va en `lib/` como funciones puras, con su test en `tests/`.
- Usa mensajes de commit con prefijo (`fix:`, `feat:`, `docs:`, `test:`, `ci:`, `chore:`).
- Describe en el PR qué cambia y por qué. Si es un cambio visual, agrega capturas.

## Reportar bugs o proponer ideas

Abre un issue con los pasos para reproducir el problema o con la descripción de lo que propones. No incluyas tokens, client secrets ni datos personales.

## Nota sobre Next.js 16

Next.js 16 cambia varias cosas respecto a versiones anteriores, por ejemplo `proxy.ts` en lugar de `middleware.ts` y APIs de request asíncronas. Antes de escribir código, revisa la documentación incluida en `node_modules/next/dist/docs/`.
