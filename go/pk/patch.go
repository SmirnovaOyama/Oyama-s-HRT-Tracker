package pk

import (
	"math"
	"slices"
	"strings"
)

// Patch pairing, ported from src/domain/shared/patch.ts: each removal ends the
// oldest patch of its hormone that is plausibly still on the skin.
const (
	patchMinWearH     = 1
	patchRemovalGrace = 24
	patchMaxOverwearH = 240
)

func patchHormone(e Ester) string {
	switch e {
	case T, TC, TE, TU:
		return "t"
	}
	if _, ok := molecularWeight[e]; ok {
		return "e2"
	}
	return ""
}

// Testosterone esters, named here only so patch removals can tell hormones apart.
const (
	T  Ester = "T"
	TC Ester = "TC"
	TE Ester = "TE"
	TU Ester = "TU"
)

func plannedWearH(ev DoseEvent) (float64, bool) {
	v, ok := ev.extra("patchWearH")
	return v, ok && v > 0
}

func wearOrInf(ev DoseEvent) float64 {
	if w, ok := plannedWearH(ev); ok {
		return w
	}
	return math.Inf(1)
}

func cmpFloat(a, b float64) int {
	switch {
	case a < b:
		return -1
	case a > b:
		return 1
	}
	return 0
}

// patchWearTimes returns, for each event, how long a patch application stays
// on; math.MaxFloat64 when nothing ends it. Other events get 0.
func patchWearTimes(events []DoseEvent) []float64 {
	var applies, removals []int
	for i, ev := range events {
		switch ev.Route {
		case PatchApply:
			applies = append(applies, i)
		case PatchRemove:
			removals = append(removals, i)
		}
	}
	slices.SortStableFunc(applies, func(i, j int) int {
		a, b := events[i], events[j]
		if c := cmpFloat(a.TimeH, b.TimeH); c != 0 {
			return c
		}
		if c := cmpFloat(wearOrInf(a), wearOrInf(b)); c != 0 && !(math.IsInf(wearOrInf(a), 1) && math.IsInf(wearOrInf(b), 1)) {
			return c
		}
		if c := cmpFloat(a.DoseMG, b.DoseMG); c != 0 {
			return c
		}
		if c := cmpFloat(a.Extras["releaseRateUGPerDay"], b.Extras["releaseRateUGPerDay"]); c != 0 {
			return c
		}
		if c := strings.Compare(string(a.Ester), string(b.Ester)); c != 0 {
			return c
		}
		return strings.Compare(a.ID, b.ID)
	})
	rank := func(ev DoseEvent) int {
		switch patchHormone(ev.Ester) {
		case "e2":
			return 0
		case "t":
			return 1
		}
		return 2
	}
	slices.SortStableFunc(removals, func(i, j int) int {
		if c := cmpFloat(events[i].TimeH, events[j].TimeH); c != 0 {
			return c
		}
		return rank(events[i]) - rank(events[j])
	})

	removeAt := map[int]float64{}
	var open []int
	next := 0
	for _, ri := range removals {
		r := events[ri]
		for next < len(applies) && events[applies[next]].TimeH <= r.TimeH-patchMinWearH {
			open = append(open, applies[next])
			next++
		}
		open = slices.DeleteFunc(open, func(ai int) bool {
			a := events[ai]
			w, ok := plannedWearH(a)
			return ok && a.TimeH+w+patchRemovalGrace < r.TimeH
		})
		hormone := patchHormone(r.Ester)
		fits := func(ai int) bool { return hormone == "" || patchHormone(events[ai].Ester) == hormone }
		if idx := slices.IndexFunc(open, fits); idx >= 0 {
			removeAt[open[idx]] = r.TimeH
			open = slices.Delete(open, idx, idx+1)
			continue
		}
		last := next - 1
		for last >= 0 && !fits(applies[last]) {
			last--
		}
		if last < 0 {
			continue
		}
		first := last
		for first > 0 && events[applies[first-1]].TimeH == events[applies[last]].TimeH {
			first--
		}
		for i := first; i <= last; i++ {
			ai := applies[i]
			if _, taken := removeAt[ai]; !fits(ai) || taken {
				continue
			}
			w, _ := plannedWearH(events[ai])
			if r.TimeH > events[ai].TimeH+w+patchMaxOverwearH {
				continue
			}
			removeAt[ai] = r.TimeH
			break
		}
	}

	out := make([]float64, len(events))
	for _, ai := range applies {
		ev := events[ai]
		switch at, ok := removeAt[ai]; {
		case ok && at > ev.TimeH:
			out[ai] = at - ev.TimeH
		default:
			if w, ok := plannedWearH(ev); ok {
				out[ai] = w
			} else {
				out[ai] = math.MaxFloat64
			}
		}
	}
	return out
}
