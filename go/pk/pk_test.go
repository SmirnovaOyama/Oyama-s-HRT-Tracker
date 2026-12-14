package pk

import (
	"encoding/json"
	"math"
	"os"
	"testing"
)

// testdata/e2_reference.json was produced by the TypeScript engine
// (resolveParams + PrecomputedEventModel from src/domain) for the same cases.
type refCase struct {
	Name    string       `json:"name"`
	Weight  float64      `json:"weight"`
	Birth   *int         `json:"birth"`
	Events  []DoseEvent  `json:"events"`
	Samples [][2]float64 `json:"samples"`
}

func TestMatchesTypeScript(t *testing.T) {
	raw, err := os.ReadFile("testdata/e2_reference.json")
	if err != nil {
		t.Fatal(err)
	}
	var cases []refCase
	if err := json.Unmarshal(raw, &cases); err != nil {
		t.Fatal(err)
	}
	for _, rc := range cases {
		c, err := NewCurve(rc.Events, rc.Birth, rc.Weight)
		if err != nil {
			t.Fatalf("%s: %v", rc.Name, err)
		}
		worst := 0.0
		for _, s := range rc.Samples {
			got, want := c.E2(s[0]), s[1]
			diff := math.Abs(got - want)
			if diff > 1e-9*math.Max(1, math.Abs(want)) {
				t.Errorf("%s at t=%v: got %.12g, want %.12g", rc.Name, s[0], got, want)
				break
			}
			worst = math.Max(worst, diff)
		}
		t.Logf("%-22s %4d samples, worst abs diff %.2e pg/mL", rc.Name, len(rc.Samples), worst)
	}
}
