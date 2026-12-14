// Command native is the trial of the Oyama HRT Tracker as a native app in
// MyGo: the estradiol curve page, drawn by MyGo on the GPU with no web page,
// from the Go port of the PK model in ../pk.
//
//	go run .
package main

import (
	"fmt"
	"log"
	"math"

	"github.com/SmirnovaOyama/Oyama-s-HRT-Tracker/go/pk"
	"github.com/egoist/mygo"
	"github.com/egoist/mygo/ui"
	"github.com/egoist/mygo/ui/chart"
)

var (
	routes      = []pk.Route{pk.Injection, pk.Oral, pk.Sublingual, pk.Gel}
	routeLabels = []string{"注射", "口服", "舌下", "凝胶"}
	esters      = []string{"EV", "EC", "EB", "EN", "EU", "E2"}
)

type app struct {
	route  int
	ester  string
	dose   float64
	every  float64 // days
	count  float64
	weight float64

	key          string
	xs, ys       []float32
	top          float64
	days         float64
	peak, trough float64
	err          string
}

func newApp() *app {
	return &app{ester: "EV", dose: 5, every: 7, count: 6, weight: 60}
}

// compute reruns the model only when an input changed.
func (a *app) compute() {
	key := fmt.Sprint(a.route, a.ester, a.dose, a.every, a.count, a.weight)
	if key == a.key {
		return
	}
	a.key, a.err = key, ""
	ester := pk.Ester(a.ester)
	if routes[a.route] != pk.Injection {
		ester = pk.E2
	}
	n := int(a.count)
	events := make([]pk.DoseEvent, n)
	for i := range events {
		events[i] = pk.DoseEvent{Route: routes[a.route], Ester: ester, DoseMG: a.dose, TimeH: float64(i) * a.every * 24}
	}
	curve, err := pk.NewCurve(events, nil, a.weight)
	if err != nil {
		a.err = err.Error()
		return
	}
	spanH := (float64(n)*a.every + 14) * 24
	const samples = 1500
	a.xs, a.ys = make([]float32, samples), make([]float32, samples)
	values := make([]float64, samples)
	maxV := 0.0
	for i := range values {
		values[i] = curve.E2(spanH * float64(i) / (samples - 1))
		maxV = math.Max(maxV, values[i])
	}
	a.top = chart.NewLinear(0, maxV).Nice(4).Hi
	for i, v := range values {
		a.xs[i] = float32(i) / (samples - 1)
		a.ys[i] = float32(v / a.top)
	}
	a.days = spanH / 24
	last := float64(n-1) * a.every * 24
	a.peak, a.trough = 0, math.Inf(1)
	for t := last - a.every*24; t <= last; t += 0.25 {
		c := curve.E2(t)
		a.peak, a.trough = math.Max(a.peak, c), math.Min(a.trough, c)
	}
}

func (a *app) view(c *ui.Context) {
	a.compute()
	t := c.Theme()
	ui.Column(c).Fill().Padding(32).Gap(20).Children(func() {
		ui.Text(c, "雌二醇浓度估算").FontSize(22).Bold()
		ui.Row(c).Gap(16).Children(func() {
			ui.Field(c, "途径", func() { ui.Segmented(c, &a.route, routeLabels...) })
			if routes[a.route] == pk.Injection {
				ui.Field(c, "药物", func() { ui.Select(c, &a.ester, esters).Width(90) })
			}
			ui.Field(c, "剂量 mg", func() { ui.NumberInput(c, &a.dose, 0.1, 200, 0.5).Width(110) })
			ui.Field(c, "间隔 天", func() { ui.NumberInput(c, &a.every, 0.25, 60, 0.5).Width(110) })
			ui.Field(c, "次数", func() { ui.NumberInput(c, &a.count, 1, 40, 1).Width(100) })
			ui.Field(c, "体重 kg", func() { ui.NumberInput(c, &a.weight, 30, 200, 1).Width(110) })
		})
		if a.err != "" {
			ui.Text(c, a.err).TextColor(t.Danger)
			return
		}
		y := chart.NewLinear(0, a.top)
		x := chart.NewLinear(0, a.days)
		label := func(side chart.Side, tick chart.Tick) {
			ui.Text(c, tick.Label).NoWrap().FontSize(11).TextColor(t.TextMuted)
		}
		chart.Plot(c, chart.Axes{Left: y.Ticks(4), Bottom: x.Ticks(8), Label: label}, func(area ui.Element) {
			area.Label("雌二醇浓度曲线，单位 pg/mL").Draw(func(p *ui.Painter, r ui.Rect) {
				for _, tick := range y.Ticks(4) {
					p.Line(r.X, chart.Y(r, tick.At), r.X+r.W, chart.Y(r, tick.At), 1, t.Border)
				}
				p.StrokePath(chart.Line(r, a.xs, a.ys, chart.CurveLinear), 1.5, t.Text)
			})
		}).Height(320).Gap(6)
		ui.Row(c).Gap(40).Children(func() {
			stat := func(name string, v float64) {
				ui.Column(c).Gap(2).Children(func() {
					ui.Text(c, name).FontSize(12).TextColor(t.TextMuted)
					ui.Textf(c, "%.0f pg/mL", v).FontSize(24).Bold()
				})
			}
			if a.count > 1 {
				stat("最后一个间隔峰值", a.peak)
				stat("谷值", a.trough)
			}
		})
		ui.Text(c, "Go 和 MyGo 试写，模型与网页版逐点一致。仅供参考，不能替代血检").FontSize(12).TextColor(t.TextMuted)
	})
}

func main() {
	a := newApp()
	mygo.App.WhenReady(func() {
		mygo.NewWindow(mygo.WindowOptions{
			Title:   "Oyama HRT Tracker",
			Width:   960,
			Height:  640,
			Content: ui.View(a.view),
		})
	})
	if err := mygo.App.Run(); err != nil {
		log.Fatal(err)
	}
}
