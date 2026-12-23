import { createContext, useContext } from "react";
// src/provider/evalSvcContext.ts
var EvalSvcContext = createContext(null);
function useEvalSvc() {
	const ctx = useContext(EvalSvcContext);
	if (!ctx) throw new Error("useEvalSvc must be used inside <EvalSvcProvider>");
	return ctx;
}
export { useEvalSvc as n, EvalSvcContext as t };

//# sourceMappingURL=evalSvcContext-DXna1gjv.js.map