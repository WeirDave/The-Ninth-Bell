// Stands in for the GPU parts of three.js so the game can be played without a screen.
export * from 'real-three';
const noop = () => {};
export class WebGLRenderer { constructor() { this.domElement = { addEventListener: noop }; this.shadowMap = {}; this.info = {}; this.capabilities = { getMaxAnisotropy: () => 1 }; } setPixelRatio() {} setSize() {} render() {} setRenderTarget() {} getRenderTarget() { return null; } }
export class PMREMGenerator { fromScene() { return { texture: null }; } fromEquirectangular() { return { texture: null }; } dispose() {} compileEquirectangularShader() {} }
