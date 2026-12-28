class P {
  constructor(o) {
    this.passes = [];
    this.uniforms = o?.uniforms || { t: {}, vig: {}, hurt: { value: 0 }, sat: {} };
  }
  addPass(p) {
    this.passes.push(p);
  }
  render() {}
  setSize() {}
  setPixelRatio() {}
}
export { P as EffectComposer, P as RenderPass, P as UnrealBloomPass, P as OutputPass, P as ShaderPass };
