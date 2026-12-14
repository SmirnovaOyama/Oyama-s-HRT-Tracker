# Go rewrite trial

A first step toward rewriting the tracker in Go. Nothing here is used by the
live site yet.

- `pk/`: the estradiol PK model (injection, oral, sublingual, gel, patch) from `src/domain`, ported
  to Go. `go test ./pk/` checks it against output of the TypeScript engine
  (`pk/testdata/e2_reference.json`, 18 regimens, 1925 time points each); the
  two agree to about 1e-13 pg/mL.
- `cmd/hrtcurve/`: one server-rendered page that draws the curve for a
  repeating dose, plain HTML and SVG with no JavaScript.

```
cd go
go test ./...
go run ./cmd/hrtcurve -addr :8080
```

Not ported yet: pellet, CPA, testosterone, SHBG and the
other submodels, calibration, storage, encryption, accounts and sharing.
