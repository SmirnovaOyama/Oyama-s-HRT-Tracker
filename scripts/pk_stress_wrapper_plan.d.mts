export declare const CANONICAL_STRESS_OUT: string;
export declare const CANONICAL_STRESS_REPORT: string;
export declare const CANONICAL_STRESS_PLOTS: string;

export interface StressInvocationPlan {
    runnerArgs: string[];
    pythonExtraArgs: string[];
    outPath: string;
    reportPath: string | null;
    plotsDir: string | null;
    smoke: boolean;
    isolatedRun: boolean;
    protocolDefault: boolean;
}

export declare function planStressInvocation(argv: string[], root: string): StressInvocationPlan;
