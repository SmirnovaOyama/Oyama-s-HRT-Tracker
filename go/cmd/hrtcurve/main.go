// Command hrtcurve is a trial page for the Go rewrite: a small web server
// that draws the estradiol curve for a repeating dose with the ported pk
// package, rendered on the server as plain HTML and SVG, with no JavaScript.
//
//	go run ./cmd/hrtcurve -addr :8080
//	open http://localhost:8080/?route=injection&ester=EV&dose=5&every=7&weight=60
package main

import (
	"flag"
	"fmt"
	"html/template"
	"log"
	"math"
	"net/http"
	"strconv"
	"strings"

	"github.com/SmirnovaOyama/Oyama-s-HRT-Tracker/go/pk"
)

type form struct {
	Route  string
	Ester  string
	Dose   float64
	Every  float64 // days between doses
	Count  int
	Weight float64
}

type view struct {
	form
	Esters       []string
	Path         template.HTML
	YTicks       []tick
	XTicks       []tick
	Peak, Trough string
	Err          string
}

type tick struct {
	Pos   float64
	Label string
}

const (
	w, h       = 720.0, 320.0
	padL, padR = 56.0, 16.0
	padT, padB = 16.0, 36.0
)

func parse(r *http.Request) form {
	f := form{Route: "injection", Ester: "EV", Dose: 5, Every: 7, Count: 6, Weight: 60}
	q := r.URL.Query()
	if v := q.Get("route"); v == "oral" || v == "injection" {
		f.Route = v
	}
	if v := q.Get("ester"); v != "" {
		f.Ester = strings.ToUpper(v)
	}
	num := func(key string, dst *float64, lo, hi float64) {
		if v, err := strconv.ParseFloat(q.Get(key), 64); err == nil && v >= lo && v <= hi {
			*dst = v
		}
	}
	num("dose", &f.Dose, 0.01, 1000)
	num("every", &f.Every, 0.25, 90)
	num("weight", &f.Weight, 20, 300)
	if v, err := strconv.Atoi(q.Get("count")); err == nil && v >= 1 && v <= 60 {
		f.Count = v
	}
	return f
}

func render(f form) view {
	v := view{form: f, Esters: []string{"E2", "EV", "EC", "EB", "EN", "EU"}}
	var events []pk.DoseEvent
	for i := 0; i < f.Count; i++ {
		events = append(events, pk.DoseEvent{Route: pk.Route(f.Route), Ester: pk.Ester(f.Ester), DoseMG: f.Dose, TimeH: float64(i) * f.Every * 24})
	}
	curve, err := pk.NewCurve(events, nil, f.Weight)
	if err != nil {
		v.Err = err.Error()
		return v
	}
	spanH := (float64(f.Count)*f.Every + 14) * 24
	const n = 1200
	ys := make([]float64, n)
	maxY := 0.0
	for i := range ys {
		ys[i] = curve.E2(spanH * float64(i) / (n - 1))
		maxY = math.Max(maxY, ys[i])
	}
	top := niceCeil(maxY)
	x := func(t float64) float64 { return padL + (w-padL-padR)*t/spanH }
	y := func(c float64) float64 { return h - padB - (h-padT-padB)*c/top }
	var b strings.Builder
	for i, c := range ys {
		cmd := "L"
		if i == 0 {
			cmd = "M"
		}
		fmt.Fprintf(&b, "%s%.1f %.1f ", cmd, x(spanH*float64(i)/(n-1)), y(c))
	}
	v.Path = template.HTML(b.String())
	for i := 0; i <= 4; i++ {
		c := top * float64(i) / 4
		v.YTicks = append(v.YTicks, tick{y(c), strconv.FormatFloat(c, 'f', -1, 64)})
	}
	days := spanH / 24
	step := math.Max(1, math.Ceil(days/8))
	for d := 0.0; d <= days; d += step {
		v.XTicks = append(v.XTicks, tick{x(d * 24), fmt.Sprintf("%g", d)})
	}
	// Steady-state peak and trough over the last full interval.
	lastStart := float64(f.Count-1) * f.Every * 24
	peak, trough := 0.0, math.Inf(1)
	for t := lastStart - f.Every*24; t <= lastStart; t += 0.25 {
		c := curve.E2(t)
		peak, trough = math.Max(peak, c), math.Min(trough, c)
	}
	if f.Count > 1 {
		v.Peak, v.Trough = fmt.Sprintf("%.0f", peak), fmt.Sprintf("%.0f", trough)
	}
	return v
}

func niceCeil(x float64) float64 {
	if x <= 0 {
		return 1
	}
	p := math.Pow(10, math.Floor(math.Log10(x)))
	for _, m := range []float64{1, 2, 2.5, 5, 10} {
		if m*p >= x {
			return m * p
		}
	}
	return 10 * p
}

var page = template.Must(template.New("page").Parse(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>雌二醇曲线 · Go 试写</title>
<style>
body{margin:0;background:#fff;color:#000;font:15px/1.5 "Source Han Sans SC","Noto Sans CJK SC",system-ui,sans-serif}
main{max-width:760px;margin:40px auto;padding:0 20px}
h1{font-size:22px;font-weight:600;margin:0 0 24px}
form{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:12px;margin-bottom:24px}
label{display:flex;flex-direction:column;font-size:12px;color:#555}
input,select,button{font:inherit;border:1px solid #000;background:#fff;padding:6px 8px;border-radius:0}
button{background:#000;color:#fff;cursor:pointer;align-self:end}
svg{width:100%;height:auto;display:block}
.stats{display:flex;gap:32px;margin-top:16px}.stats b{display:block;font-size:24px;font-weight:600}
.err{border:1px solid #000;padding:12px}
small{color:#555}
</style></head><body><main>
<h1>雌二醇浓度估算</h1>
<form method="get">
<label>途径<select name="route"><option value="injection"{{if eq .Route "injection"}} selected{{end}}>注射</option><option value="oral"{{if eq .Route "oral"}} selected{{end}}>口服</option></select></label>
<label>药物<select name="ester">{{range .Esters}}<option{{if eq . $.Ester}} selected{{end}}>{{.}}</option>{{end}}</select></label>
<label>剂量 mg<input name="dose" type="number" step="any" value="{{.Dose}}"></label>
<label>间隔 天<input name="every" type="number" step="any" value="{{.Every}}"></label>
<label>次数<input name="count" type="number" value="{{.Count}}"></label>
<label>体重 kg<input name="weight" type="number" step="any" value="{{.Weight}}"></label>
<button>计算</button>
</form>
{{if .Err}}<p class="err">{{.Err}}</p>{{else}}
<svg viewBox="0 0 720 320" role="img" aria-label="雌二醇浓度曲线">
{{range .YTicks}}<line x1="56" x2="704" y1="{{.Pos}}" y2="{{.Pos}}" stroke="#e5e5e5"/><text x="48" y="{{.Pos}}" dy="4" text-anchor="end" font-size="11">{{.Label}}</text>{{end}}
{{range .XTicks}}<text x="{{.Pos}}" y="304" text-anchor="middle" font-size="11">{{.Label}}</text>{{end}}
<text x="704" y="318" text-anchor="end" font-size="11" fill="#555">天</text>
<text x="8" y="12" font-size="11" fill="#555">pg/mL</text>
<path d="{{.Path}}" fill="none" stroke="#000" stroke-width="1.5"/>
</svg>
{{if .Peak}}<div class="stats"><div><small>最后一个间隔峰值</small><b>{{.Peak}}</b></div><div><small>谷值</small><b>{{.Trough}}</b></div></div>{{end}}
{{end}}
<p><small>Go 试写页面，模型与网页版 src/domain 逐点一致。仅供参考，不能替代血检</small></p>
</main></body></html>`))

func main() {
	addr := flag.String("addr", ":8080", "listen address")
	flag.Parse()
	http.HandleFunc("/", func(rw http.ResponseWriter, r *http.Request) {
		rw.Header().Set("Content-Type", "text/html; charset=utf-8")
		if err := page.Execute(rw, render(parse(r))); err != nil {
			log.Print(err)
		}
	})
	log.Printf("listening on %s", *addr)
	log.Fatal(http.ListenAndServe(*addr, nil))
}
