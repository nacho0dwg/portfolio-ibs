# Portfolio — Ignacio Blanche Soria

## Descripción

Sitio web de portfolio de arquitectura y visualización arquitectónica.

Página única con scroll bloqueado y sistema de cartas apiladas.

## Stack

- HTML + CSS + JavaScript vanilla

- Sin frameworks ni dependencias externas

## Estructura de carpetas

portfolio/

├── [CLAUDE.md](http://CLAUDE.md)

├── index.html

├── css/

│   └── main.css

├── js/

│   └── main.js

├── assets/

│   ├── textures/

│   │   └── paper.jpg

│   └── projects/

│       └── [nombre-proyecto]/

│           ├── card.jpg

│           └── hover.jpg

└── data/

    └── projects.js

## Comportamiento principal — Home

### Fondo

Textura de papel blanco casi puro, levemente arrugado, muy sutil.

Generada con CSS (noise/grain) si no hay imagen de textura disponible.

### Sistema de cartas

- Dos columnas alternadas: izquierda y derecha

- Al scrollear la página NO baja — las cartas aparecen desde abajo y se apilan

- Cada carta tiene un offset de posición randomizado (sin rotación, siempre rectas)

- Efecto de cartas tiradas sobre una mesa

- Cuando se apilan todas las cartas, el scroll se libera y la página puede seguir bajando

### Estados de las cartas

- Reposo: imagen en blanco y negro (CSS filter: grayscale 100%)

- Hover: imagen en color completo + en el lado opuesto aparece una imagen fantasma (baja opacidad, sin marco, suelta)

### Texto anclado

- Nombre del proyecto, año y categoría siempre visibles en pantalla

- Se reemplazan suavemente (fade) con cada carta nueva que aparece

## Datos de proyectos

Definidos en data/projects.js con esta estructura:

```js

const projects = [

  {

    name: "Nombre del proyecto",

    year: "2024",

    category: "Visualización",

    card: "assets/projects/nombre/card.jpg",

    hover: "assets/projects/nombre/hover.jpg",

  }

]

```

## Estética general

- Tipografía: serif elegante para títulos, sans-serif liviana para metadata

- Sin bordes, sin sombras pesadas, sin decoración innecesaria

- Todo el peso visual lo llevan las imágenes