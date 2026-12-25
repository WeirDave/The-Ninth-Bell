class P { constructor() { this.passes = []; this.uniforms = { t: {}, vig: {}, hurt: { value: 0 }, sat: {} }; } addPass(p) { this.passes.push(p); } render() {} setSize() {} setPixelRatio() {} }
export { P as EffectComposer, P as RenderPass, P as UnrealBloomPass, P as OutputPass, P as ShaderPass };
