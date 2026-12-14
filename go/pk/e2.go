package pk

import (
	"fmt"
	"math"
)

type Route string
type Ester string

const (
	Injection   Route = "injection"
	Oral        Route = "oral"
	Sublingual  Route = "sublingual"
	Gel         Route = "gel"
	PatchApply  Route = "patchApply"
	PatchRemove Route = "patchRemove"

	E2 Ester = "E2"
	EB Ester = "EB"
	EV Ester = "EV"
	EC Ester = "EC"
	EN Ester = "EN"
	EU Ester = "EU"
)

// DoseEvent is one logged dose. TimeH is hours since 1970-01-01 UTC. Extras
// uses the same keys as the TypeScript ExtraKey enum (sublingualTheta,
// sublingualTier, gelSite, releaseRateUGPerDay, patchWearH, ...).
type DoseEvent struct {
	ID     string             `json:"id"`
	Route  Route              `json:"route"`
	Ester  Ester              `json:"ester"`
	DoseMG float64            `json:"doseMG"`
	TimeH  float64            `json:"timeH"`
	Extras map[string]float64 `json:"extras,omitempty"`
}

func (ev DoseEvent) extra(key string) (float64, bool) {
	v, ok := ev.Extras[key]
	if !ok || math.IsNaN(v) || math.IsInf(v, 0) {
		return 0, false
	}
	return v, true
}

// Params are the resolved rate constants for one dose (PKParams in TS).
// K2Slow and K3Fast are only set for sublingual doses; RateMGh only for a
// patch with a labelled release rate.
type Params struct {
	FracFast, K1Fast, K1Slow, K2, K3, F   float64
	K2Slow, K3Fast, FFast, FSlow, RateMGh float64
}

// Model constants, copied from src/domain/constants.ts.
const (
	vdPerKG      = 2.0 // L/kg for estradiol
	kClear       = 0.41
	kClearInj    = 0.041
	depotK1Corr  = 1.0
	oralBio      = 0.03
	oralKAbsE2   = 0.32
	oralKAbsEV   = 0.05
	slKAbs       = 1.8
	slKElim      = 1.2
	gelK1        = 0.0193
	patchK1      = 0.0075
	refWeightKG  = 70
	ageRefYears  = 54
	ageMaxYears  = 75
	hoursPerYear = 365.2425 * 24
	clExponent   = 0.75
	vExponent    = 1.0
	mwE2         = 272.38
)

var (
	oralKE1Pool = math.Ln2 / 14.36

	molecularWeight = map[Ester]float64{E2: 272.38, EB: 376.5, EV: 356.5, EC: 396.58, EN: 384.56, EU: 440.66}
	// Formation fraction of an injected ester (DEFAULT_PK_PARAMS.e2_ff_*).
	injFF       = map[Ester]float64{E2: 1.0, EB: 0.1092, EV: 0.0623, EC: 0.1173, EN: 0.12, EU: 0.04}
	depotFrac   = map[Ester]float64{EB: 0.9, EV: 0.4, EC: 0.229164549, EN: 0.05, EU: 0.08, E2: 1.0}
	depotK1Fast = map[Ester]float64{EB: 0.144, EV: 0.0216, EC: 0.005035046, EN: 0.001, EU: 0.006, E2: 0.5}
	depotK1Slow = map[Ester]float64{EB: 0.114, EV: 0.0138, EC: 0.004510574, EN: 0.005, EU: 0.0022, E2: 0}
	esterK2     = map[Ester]float64{EB: 0.09, EV: 0.07, EC: 0.045, EN: 0.015, EU: 0.012, E2: 0}

	// Sublingual tiers quick, casual, standard, strict (DEFAULT_PK_PARAMS.e2_sl_*).
	slTierTheta = []float64{0.01, 0.04, 0.11, 0.18}
	// Gel sites arm, thigh, scrotal (DEFAULT_PK_PARAMS.e2_gel_*).
	gelSiteBio = []float64{0.05, 0.05, 0.25}

	e2AgeSlope       = math.Log(1/0.75) / (79 - 27)
	e2AdultClearAt19 = math.Exp(-e2AgeSlope * (19 - ageRefYears))
)

// toE2Factor is mg of estradiol per mg of the ester as logged.
func toE2Factor(e Ester) float64 {
	if e == E2 {
		return 1
	}
	return mwE2 / molecularWeight[e]
}

func pubertyMaturationFactor(age float64) float64 {
	switch {
	case age < 10:
		return 0.7
	case age >= 19:
		return 1
	case age < 12:
		return 0.7 + (0.78-0.7)*((age-10)/2)
	case age < 15:
		return 0.78 + (0.9-0.78)*((age-12)/3)
	default:
		return 0.9 + (1-0.9)*((age-15)/4)
	}
}

// ageClearanceMultiplier scales estradiol clearance by age; 1 without a birth year.
func ageClearanceMultiplier(birthYear *int, timeH float64) float64 {
	if birthYear == nil {
		return 1
	}
	age := 1970 + timeH/hoursPerYear - (float64(*birthYear) + 0.5)
	if age < 19 {
		return e2AdultClearAt19 * pubertyMaturationFactor(age)
	}
	return math.Exp(-e2AgeSlope * (math.Min(ageMaxYears, age) - ageRefYears))
}

func weightK3Factor(weightKG float64) float64 {
	w := math.Max(1, weightKG)
	if weightKG == 0 {
		w = refWeightKG
	}
	r := w / refWeightKG
	return math.Pow(r, clExponent) / math.Pow(r, vExponent)
}

func e2Clearance(ev DoseEvent, birthYear *int, weightKG float64) float64 {
	k := kClear
	if ev.Route == Injection {
		k = kClearInj
	}
	return k * ageClearanceMultiplier(birthYear, ev.TimeH) * weightK3Factor(weightKG)
}

// ResolveParams picks the rate constants for one dose.
func ResolveParams(ev DoseEvent, birthYear *int, weightKG float64) (Params, error) {
	if _, ok := molecularWeight[ev.Ester]; !ok {
		return Params{}, fmt.Errorf("pk: ester %q is not ported yet", ev.Ester)
	}
	k3 := e2Clearance(ev, birthYear, weightKG)
	toE2 := toE2Factor(ev.Ester)
	switch ev.Route {
	case Injection:
		F := injFF[ev.Ester] * toE2
		return Params{
			FracFast: depotFrac[ev.Ester],
			K1Fast:   depotK1Fast[ev.Ester] * depotK1Corr,
			K1Slow:   depotK1Slow[ev.Ester] * depotK1Corr,
			K2:       esterK2[ev.Ester],
			K3:       k3,
			F:        F, FFast: F, FSlow: F,
		}, nil
	case Oral:
		k1, k2 := oralKAbsE2, oralKE1Pool
		if ev.Ester == EV {
			k1, k2 = oralKAbsEV, 0
		}
		F := oralBio * toE2
		return Params{FracFast: 1, K1Fast: k1, K2: k2, K3: k3, F: F, FFast: F, FSlow: F}, nil
	case Sublingual:
		theta := slTierTheta[2]
		if v, ok := ev.Extras["sublingualTheta"]; ok {
			if !math.IsNaN(v) && !math.IsInf(v, 0) {
				theta = math.Min(1, math.Max(0, v))
			}
		} else if v, ok := ev.extra("sublingualTier"); ok {
			theta = slTierTheta[clampIndex(v, len(slTierTheta))]
		}
		p := Params{
			FracFast: theta,
			K1Fast:   slKAbs,
			K1Slow:   oralKAbsE2,
			K2:       esterK2[ev.Ester],
			K2Slow:   oralKE1Pool,
			K3:       k3,
			FFast:    toE2,
			FSlow:    oralBio * toE2,
		}
		if ev.Ester == EV {
			p.K1Slow, p.K2Slow = oralKAbsEV, 0
		}
		p.F = theta*p.FFast + (1-theta)*p.FSlow
		p.K3Fast = k3
		if p.K2 == 0 {
			// Plain estradiol's mucosal share declines faster than clearance.
			p.K3Fast = k3 * (slKElim / kClear)
		}
		return p, nil
	case Gel:
		site := 0
		if v, ok := ev.extra("gelSite"); ok {
			site = clampIndex(v, len(gelSiteBio))
		}
		F := gelSiteBio[site] * toE2
		return Params{FracFast: 1, K1Fast: gelK1, K3: k3, F: F, FFast: F, FSlow: F}, nil
	case PatchRemove:
		return Params{K3: k3}, nil
	case PatchApply:
		F := toE2
		p := Params{FracFast: 1, K3: k3, F: F, FFast: F, FSlow: F}
		if r, ok := ev.extra("releaseRateUGPerDay"); ok && r > 0 {
			p.RateMGh = r / 24 / 1000 * F
		} else {
			p.K1Fast = patchK1
		}
		return p, nil
	}
	return Params{}, fmt.Errorf("pk: route %q is not ported yet", ev.Route)
}

// clampIndex rounds v like Math.round and clamps it to [0, n).
func clampIndex(v float64, n int) int {
	i := int(math.Floor(v + 0.5))
	return max(0, min(n-1, i))
}

// Amount is the estradiol in the central compartment (mg) from one dose at
// timeH. wearH is the patch's resolved wear time; other routes ignore it.
func Amount(ev DoseEvent, p Params, timeH, wearH float64) float64 {
	tau := timeH - ev.TimeH
	if tau < 0 {
		return 0
	}
	dose := ev.DoseMG
	switch ev.Route {
	case Oral, Gel:
		if p.K2 > 0 {
			return analytic3C(tau, dose, p.F, p.K1Fast, p.K2, p.K3)
		}
		return analytic2C(tau, dose, p.F, p.K1Fast, p.K3)
	case Sublingual:
		fd, sd := dose*p.FracFast, dose*(1-p.FracFast)
		var fast, slow float64
		if p.K2 > 0 {
			fast = analytic3C(tau, fd, p.FFast, p.K1Fast, p.K2, p.K3Fast)
		} else {
			fast = analytic2C(tau, fd, p.FFast, p.K1Fast, p.K3Fast)
		}
		if p.K2Slow > 0 {
			slow = analytic3C(tau, sd, p.FSlow, p.K1Slow, p.K2Slow, p.K3)
		} else {
			slow = analytic2C(tau, sd, p.FSlow, p.K1Slow, p.K3)
		}
		return fast + slow
	case PatchRemove:
		return 0
	case PatchApply:
		if p.RateMGh > 0 {
			if tau <= wearH {
				return p.RateMGh / p.K3 * (1 - math.Exp(-p.K3*tau))
			}
			atRemoval := p.RateMGh / p.K3 * (1 - math.Exp(-p.K3*wearH))
			return atRemoval * math.Exp(-p.K3*(tau-wearH))
		}
		if tau > wearH {
			return analytic2C(wearH, dose, p.F, p.K1Fast, p.K3) * math.Exp(-p.K3*(tau-wearH))
		}
		return analytic2C(tau, dose, p.F, p.K1Fast, p.K3)
	}
	// Injection: two-part depot.
	fast, slow := dose*p.FracFast, dose*(1-p.FracFast)
	if p.K2 > 0 {
		return analytic3C(tau, fast, p.F, p.K1Fast, p.K2, p.K3) +
			analytic3C(tau, slow, p.F, p.K1Slow, p.K2, p.K3)
	}
	return analytic2C(tau, fast, p.F, p.K1Fast, p.K3) +
		analytic2C(tau, slow, p.F, p.K1Slow, p.K3)
}

// Curve is a set of doses resolved for one person.
type Curve struct {
	events   []DoseEvent
	params   []Params
	wearH    []float64
	volumeML float64
}

func NewCurve(events []DoseEvent, birthYear *int, weightKG float64) (*Curve, error) {
	if weightKG <= 0 {
		return nil, fmt.Errorf("pk: body weight must be positive")
	}
	c := &Curve{events: events, volumeML: vdPerKG * weightKG * 1000}
	for _, ev := range events {
		p, err := ResolveParams(ev, birthYear, weightKG)
		if err != nil {
			return nil, err
		}
		c.params = append(c.params, p)
	}
	c.wearH = patchWearTimes(events)
	return c, nil
}

// E2 is the estimated serum estradiol in pg/mL at timeH.
func (c *Curve) E2(timeH float64) float64 {
	total := 0.0
	for i, ev := range c.events {
		total += Amount(ev, c.params[i], timeH, c.wearH[i])
	}
	return total * 1e9 / c.volumeML
}
