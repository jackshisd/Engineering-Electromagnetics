# ECE 101A Engineering Electromagnetics

A local, static course website inspired by the layout of the ECE 121B study guide in `Documents/ECE121B Demos`.

## Run

From this folder, run `node server.mjs` and open `http://localhost:4173`. The site has no package dependencies or build step. Use the local server for the lecture reader; browser file URLs do not reliably load PDF.js modules and workers.

The 17 lecture PDFs are local copies of the ECE 101A lecture collection in Documents. Interactive demos are illustrative teaching models; they are not substitutes for the lecture slides.

Each lecture page places a continuously scrollable PDF on the left. The right pane follows the slide with the largest visible area and shows a related demo when one is mapped. On narrow screens the two panels stack.

The source repository is `https://github.com/jackshisd/Engineering-Electromagnetics.git`.
