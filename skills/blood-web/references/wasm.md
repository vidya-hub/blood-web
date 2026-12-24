# The WebAssembly boundary

Checked against Blood 0.0.22.

## Build

```sh
blood check .
blood build app --cdylib --target wasm32-unknown-unknown -o ../dist/app.wasm
```

`app` is the package name. If the build cannot find a WebAssembly linker, install LLVM's `wasm-ld` or point `BLOOD_WASM_LD` at one.

The package must list the C symbols it exports. A trailing `*` matches a prefix:

```blood
Package { name: "app", ffi: Ffi { symbols: ["g_*"] } }
```

`blood check` does not catch a missing entry. `blood build` does.

## Exports

```blood
@export("g_step")
pub fn g_step(mut s: [f32], input: [f32], dt: f32) { s[0] = s[0] + input[0] * dt }
```

Each slice becomes two arguments, pointer then length, in order:

```js
e.g_step(statePtr, stateLen, inputPtr, inputLen, dt);
```

- The module also exports `memory`, `blood_alloc(bytes, align)`, `blood_free(ptr, bytes)` and `__wasm_call_ctors`. Call the last one once.
- Use `>>> 0` on every returned `u32` and pointer. JavaScript reads them as signed.
- Slice lengths count elements. `blood_alloc` and `blood_free` count bytes.
- `blood_alloc` returns 0 when it fails, and its memory is **not** zeroed.
- `u64` arrives as a `BigInt`. Prefer `u32` and `f32` at the boundary.
- To return text, take a `mut out: [u8]`, copy the bytes in and return the length.

## Traps

Integer overflow and out-of-range indexes trap. JavaScript sees a thrown `RuntimeError`. The module still answers later calls, but state may be half written, so stop and report it.

Use `@overflow(wrap)` on hashes and random generators, and only there:

```blood
@overflow(wrap)
fn hash(x: u32) -> u32 { x * 747796405u32 + 2891336453u32 }
```

Float to integer conversion does not trap. It stops at the type's limits, and NaN becomes 0. That can hide a bug, so check for NaN in tests.

## When it will not compile

| Message | Cause and fix |
| --- | --- |
| `expected a newline or ';'` | Two statements on one line. Add `;`. |
| `is a keyword` | `test`, `region` and `recur` are easy to hit. Rename it. |
| `convention_mismatch` | Write `mut` at the call too: `step(mut s)`. |
| `duplicate_definition` | All files in a package share one namespace. Files need no imports, but every top-level name must be unique. |
| `type_mismatch` | No implicit conversion. Write `i.to_f32()`, `x.to_u64()`. |
| `invalid_operator` | No arithmetic overloading. Write `a.add(b)` for vectors. |
| `impl is only for traits` | Write a method as `fn V3.add(a: V3, b: V3) -> V3 { ... }`. |
| `live_view` | A value is borrowed and changed in one expression. Compute it into a `let` first. |
| `dot_call` | No such method. Read the hint and `blood guide std`. |

`let` can be reassigned without `mut`. Raw strings are `r#"..."#`, which suits shader source.
