/** One damped spring. `w` is how fast it answers (rad/s); below z = 1 it overshoots, which is the wobble. */
export class Spring {
  velocity = 0;
  constructor(
    public value = 0,
    public target = value,
    readonly w = 12,
    readonly z = 0.45,
  ) {}
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt * 120));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.velocity += (this.w * this.w * (this.target - this.value) - 2 * this.z * this.w * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
  jump(value: number) {
    this.value = this.target = value;
    this.velocity = 0;
  }
}
