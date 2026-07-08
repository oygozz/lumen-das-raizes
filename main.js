{
const game = new window.Lumen.Game(document.querySelector("#game"));
requestAnimationFrame(ts => game.loop(ts));
}
