Sprint 5 — Profesionalización del POS

## 1. Mi checklist de hábitos

Antes de cada commit:
- [ ] **Cuidar que no haya `console.log` en el código**. Agregar a stage los cambios, puede ser con `git add` o usar `git add -p`/GitHub Desktop/lazygit/VS Code/Zed que permiten agregar por línea. Revisar si hay `console.log` usando Zed editor/VS Code con Buscar en Proyecto (ctrl+shift+f) y buscar `console.`. Se puede usar también el comando `git diff --staged -U0 -G 'console\.(log|debug)'` una vez que los cambios están en stage. Si no imprime nada es que está limpio de console logs.
- [ ] **Revisar el título de cada commit**. Se usan "Conventional Commits" como formato (feat/fix/docs/chore: Título) sin punto final y 72 caracteres o menos. De preferencia con cuerpo del commit con las decisiones tomadas.

Antes de cada push:
- [ ] Correr `npm run lint` en backend/ y frontend/, y `npm run build` en frontend/ (ESLint no revisa que lo que se importa exista, eso solo lo detecta el build). Correr `npm test` en backend/ (pruebas unitarias con `node --test`) y revisar que el número de `tests` no baje.
- [ ] Levantar la app con `npm run dev` y abrir en el navegador las páginas que se tocaron, también `/login` sin sesión. Sin sesión `user` es `null`, y si un componente lee `user.algo` o lo desestructura sin revisar antes que haya sesión, `/login` se queda en blanco. Pasó en dos componentes diferentes por la misma razón, en el `Header` y en el `Login`. Ni el lint ni el build lo detectan, solo se ve abriendo la página.

Antes de cada PR:
- [ ] Correr `npm run seed` y `npm run seed:users` en backend/, con el backend arriba correr la colección de Bruno con `npm run test:api` desde la raíz. Tienen que pasar también los requests de las historias que ya están en Done, no solo los nuevos.
- [ ] Probar a mano cada criterio de aceptación de la historia, incluyendo los casos de error, y revisar con `mongosh` que lo que se guardó está en la base, y que en los casos de error la base no cambió.
- [ ] La descripción del PR dice qué cambia y cómo probarlo, y lleva `Closes #<issue>` para que el issue se cierre al hacer merge. Si cambió cómo se instala, se levanta o se prueba, el README se actualiza en el mismo PR.

Al revisar código de otros:
- [ ] Revisar después de un descanso para verlo con ojos frescos, con el checklist del Sprint 3: que haga lo que piden los criterios, que no rompa lo que ya estaba en Done, que no traiga secretos ni `console.log`. Buscar también secretos en variables `VITE_`, Vite las mete en el bundle que llega al navegador. Si algo falla, dejar comentario en el PR con qué se encontró y cómo reproducirlo, y la historia regresa a "In Progress".

---

## 2. Pipeline del POS

Trigger: Al abrir o actualizar un PR hacia main y al hacer un push a main.

Paso 1: Checkout del código del repo en la rama del PR.
Paso 2: Instalar las dependencias con `npm ci` en la raíz, backend/ y frontend/. `npm ci` instala exactamente lo que dice el `package-lock.json`. En la raíz está Bruno CLI, sin eso no corre `npm run test:api`.
Paso 3: Correr el lint con `npm run lint` en backend/ y frontend/.
Paso 4: Correr las pruebas unitarias con `npm test` en backend/.
Paso 5: Validar el build del frontend con `npm run build` en frontend/.
Paso 6: Probar endpoints (smoke tests)
   → Levantar MongoDB y correr `npm run seed` y `npm run seed:users` en backend/
   → Levantar el backend
   → Correr la colección de Bruno con `npm run test:api` desde la raíz, que ya tiene estos requests:
   → GET /api → 200 OK con `{ "status": "ok" }`
   → POST /api/auth/login → 200 OK con el token
   → GET /api/products → 200 OK
   → GET /api/products?q=cafe → 200 OK

¿Qué pasa si falla?
- El pipeline se detiene y el PR no se puede mergear (con la protección de main en GitHub). Revisar el log y ver qué parte está fallando, corregir en la misma rama y hacer push, el pipeline vuelve a correr.

¿Qué herramienta usarías?
- GitHub Actions, porque el repo ya está en GitHub y los resultados salen en el mismo PR.

---

## 3. Reflexión final

### ¿Qué aprendí que no sabía antes?

- A veces no está descrito todo lo que se va a hacer en los contratos o requerimientos y te toca tomar decisiones, está bien documentar dichas decisiones. En este caso no hubo alguien más a quién consultar y yo tuve que decidir, pero igual las dejé documentadas, ya fuera en el commit o en el PR, y en el issue de GitHub donde llevaba el tracking de mis historias. Por ejemplo, en el Kit de Arranque un documento usa 400 para los errores de validación y otro usa 400 para reglas de negocio y 422 para validación. Al final elegí la segunda y dejé la decisión documentada en la Definition of Done.
- También el curso decía que las herramientas podían no ser las que estaban sugeridas ahí, yo escogí Bruno porque el UI funciona más rápido en mi equipo, pero a final de cuentas las pruebas que fui haciendo de la API se pueden correr por la línea de comandos y eso simplifica probarlas en lugar de correr una colección en el UI y verificar los resultados uno por uno.
- Me sirvió mucho el aprender a hacer los criterios de aceptación ya que te ayuda a tener un scope de la historia más allá de lo conceptual y así mismo te permite tener mejor pensado cómo vas a probar cada criterio. 
- De git aprendí a usar stashes, ramas temporales para hacer pruebas, a sentirme más cómodo y a corregir typos en los títulos y el cuerpo. De paso aprendí lo básico de usar vim, ya que no siempre habrá un GUI o TUI para llevar el control de versiones del proyecto.

### ¿Qué fue lo más difícil?

- Llevar el proceso en sí. Al inicio a veces empezaba a trabajar directo en main por error, y tenía que pasar los cambios a mano a una rama nueva. Ir acostumbrándome a los stashes y las ramas ayudó: con `git stash` guardo los cambios, creo la rama y los recupero ahí con `git stash pop`. 
- Dividir los commits en cosas chiquitas. Quería seguir trabajando y luego me acordaba a media tarea que no había hecho commits, luego escoger línea por línea qué era de cada parte para no mezclar. Con el uso fui haciendo los commits más regularmente.
- El login fue lo más difícil en cuanto a código, aunque ya lo habíamos visto, hacerlo desde cero representó cuestionarme en realidad qué sabía y qué tenía revuelto, por ejemplo qué es el token, el payload, el JWT y la verificación.

### ¿Qué haría diferente en el próximo proyecto?

- Tendría desde el principio a la mano mi acordeón que hice para los comandos diarios para commits, qué revisar, etc.
- Revisar la rama antes de empezar (`git status` o el nombre de la rama en el editor o en el prompt de la terminal).
- Tener un plan o una historia para el setup, porque al final sí me llevó tiempo y creo que valía la pena que fuera su propia historia o por lo menos viniera estimada en el sprint.
- Pensar más en el orden de las condiciones de los guards, con early returns. Tuve ciclos infinitos con /login, a veces entre /ventas y /login.
- Estimar más honestamente, porque estoy aprendiendo el stack. Por ejemplo en la Historia 1, me tardé más de lo esperado porque tenía que desenredar los conceptos y en parte era como si los estuviera viendo por primera vez.

### ¿Cómo me siento ahora vs al inicio del curso?

Siento que podría incorporarme a un proyecto que ya tenga un proceso sin estar perdido ni esperar a que me expliquen todo. 
También me da ya más la idea de cómo llevar un proyecto propio. Tomo las decisiones de lo que ocupo, qué dará la API, qué pide el frontend y cómo lo defino. También ahora me siento más cómodo sabiendo qué son las historias y cómo tratarlas.
Estoy más cómodo corriendo los comandos de git del proceso diario, sin miedo de echar algo a perder.
