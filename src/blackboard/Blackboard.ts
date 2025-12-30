export class Blackboard {
  state: any;

  constructor(initial: any = {}) {
    this.state = {
      user: initial.user || null,
      cart: initial.cart || null,
      products: initial.products || [],
      rules: initial.rules || []
    };
  }

  get(key: string) {
    return (this.state as any)[key];
  }

  set(key: string, value: any) {
    (this.state as any)[key] = value;
  }

  toJSON() {
    return this.state;
  }
}
