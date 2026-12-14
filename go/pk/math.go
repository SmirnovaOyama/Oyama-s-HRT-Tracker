// Package pk is a Go port of the estradiol pharmacokinetic core in
// src/domain (shared/math.ts, shared/amounts.ts, transfem/e2-injection.ts,
// transfem/e2-oral.ts). It is a trial: only estradiol injections and oral
// estradiol are ported so far, and the numbers are checked against the
// TypeScript engine in pk_test.go.
package pk

import "math"

// expDivDiff1 is the first divided difference of s -> e^(-s*tau) at x and y,
// stable as x and y meet.
func expDivDiff1(x, y, tau float64) float64 {
	z := math.Abs(y-x) * tau / 2
	if z > 1 {
		return (math.Exp(-x*tau) - math.Exp(-y*tau)) / (x - y)
	}
	sinhc := 1.0
	if z != 0 {
		sinhc = math.Sinh(z) / z
	}
	return -tau * math.Exp(-(x+y)/2*tau) * sinhc
}

// expDivDiff2 is the second divided difference of s -> e^(-s*tau) at a, b, c.
// When all three rates sit within 0.5/tau it uses a Taylor series about their
// mean, as the TypeScript version does.
func expDivDiff2(a, b, c, tau float64) float64 {
	if a > b {
		a, b = b, a
	}
	if b > c {
		b, c = c, b
	}
	if a > b {
		a, b = b, a
	}
	if (c-a)*tau >= 0.5 {
		return (expDivDiff1(b, c, tau) - expDivDiff1(a, b, tau)) / (c - a)
	}
	mean := (a + b + c) / 3
	ua, ub, uc := (mean-a)*tau, (mean-b)*tau, (mean-c)*tau
	h1, h2, h3 := 1.0, 1.0, 1.0
	fact, sum := 2.0, 0.5
	for j := 1; j < 20; j++ {
		h1 *= ua
		h2 = h1 + ub*h2
		h3 = h2 + uc*h3
		fact *= float64(j + 2)
		sum += h3 / fact
	}
	return tau * tau * math.Exp(-mean*tau) * sum
}

// analytic2C is the Bateman solution: absorption ka, then elimination ke.
func analytic2C(tau, doseMG, F, ka, ke float64) float64 {
	if ka <= 0 || doseMG <= 0 {
		return 0
	}
	return -doseMG * F * ka * expDivDiff1(ka, ke, tau)
}

// analytic3C is absorption k1, ester hydrolysis k2, then elimination k3.
func analytic3C(tau, doseMG, F, k1, k2, k3 float64) float64 {
	if k1 <= 0 || doseMG <= 0 {
		return 0
	}
	return doseMG * F * k1 * k2 * expDivDiff2(k1, k2, k3, tau)
}
