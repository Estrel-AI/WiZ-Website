"use client";

import PageHero from "@/src/components/website/page-hero";
import { T } from "@/src/components/website/site-text";
import BusinessRegistrationForm from "@/src/components/auth/business-registration-form";
import DeveloperRegistrationForm from "@/src/components/auth/developer-registration-form";
import { usePlanCodes } from "@/src/hooks/use-plan-codes";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const { loading: planCodesLoading, codes: dynamicPlanCodes } = usePlanCodes();

  const [userType, setUserType] = useState<"developer" | "business">("business");
  const [isLocked, setIsLocked] = useState(false);
  const [planId, setPlanId] = useState<number>(2);
  const [planName, setPlanName] = useState<string>("Business Plan");
  const [formStep, setFormStep] = useState<"email" | "otp" | "details" | "success">("email");

  const fallbackCodes: Record<string, string> = useMemo(
    () => ({
      STARTER: "STARTER_MONTHLY",
      BUSINESS_ENTRY: "BUSINESS_ENTRY_MONTHLY",
      BUSINESS_STANDARD: "BUSINESS_STANDARD_MONTHLY",
    }),
    []
  );

  const planCode = useMemo(
    () => (key: string): string =>
      (dynamicPlanCodes && (dynamicPlanCodes as Record<string, string>)[key]) ||
      fallbackCodes[key] ||
      "",
    [dynamicPlanCodes, fallbackCodes]
  );

  useEffect(() => {
    if (!searchParams) return;
    const typeParam = searchParams.get("user_type") || searchParams.get("type");
    const planIdParam = searchParams.get("plan_id");
    const planNameParam = searchParams.get("plan_name") || searchParams.get("plan");

    if (typeParam === "business" || typeParam === "developer") {
      setUserType(typeParam);
      if (typeParam === "developer") {
        setPlanId(planIdParam ? parseInt(planIdParam, 10) : 1);
        setPlanName(planNameParam || "Starter Plan");
      } else {
        setPlanId(planIdParam ? parseInt(planIdParam, 10) : 2);
        setPlanName(planNameParam || "Business Plan");
      }
      if (planIdParam || planNameParam) {
        setIsLocked(true);
      }
    } else if (planNameParam) {
      if (planNameParam.toLowerCase().includes("business")) {
        setUserType("business");
        setPlanId(planIdParam ? parseInt(planIdParam, 10) : 2);
        setPlanName("Business Plan");
        setIsLocked(true);
      } else {
        setUserType("developer");
        setPlanId(planIdParam ? parseInt(planIdParam, 10) : 1);
        setPlanName("Starter Plan");
        setIsLocked(true);
      }
    }
  }, [searchParams]);

  return (
    <main>
      <PageHero center title={<T k="register.hero" d={"Get Started With WiiZ"} hl />} text={<T k="register.herotext" d={"Create a developer or business account."} />} />
      <section className="bg-[var(--wz-soft)] text-[var(--wz-navy)] py-8 md:py-12 px-4 flex items-center justify-center font-sans relative overflow-hidden">
        <div className="w-full max-w-2xl wz-form px-6 py-7 sm:px-10 sm:py-9 relative z-10 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-[var(--wz-soft)]">
          {!isLocked && formStep === "email" && (
            <div className="relative bg-white rounded-full p-1.5 flex mb-8 border border-[var(--wz-line)]">
              <div
                className="absolute top-1.5 bottom-1.5 w-[calc(50%-3px)] rounded-full shadow-lg transition-transform duration-300 ease-in-out bg-[var(--wz-blue)]"
                style={{ transform: userType === "developer" ? "translateX(0)" : "translateX(100%)" }}
              />
              <button
                type="button"
                onClick={() => { setUserType("developer"); setPlanId(1); setPlanName("Starter Plan"); }}
                className={`relative z-10 flex-1 py-2.5 px-6 rounded-full text-sm font-semibold transition-colors duration-300 ${userType === "developer" ? "text-white" : "text-[var(--wz-navy)]"}`}
              ><T k="register.7e08ebec" d={"Developer"} /></button>
              <button
                type="button"
                onClick={() => { setUserType("business"); setPlanId(2); setPlanName("Business Plan"); }}
                className={`relative z-10 flex-1 py-2.5 px-6 rounded-full text-sm font-semibold transition-colors duration-300 ${userType === "business" ? "text-white" : "text-[var(--wz-navy)]"}`}
              ><T k="register.d6663dda" d={"Business"} /></button>
            </div>
          )}
          <h2 className="text-xl md:text-2xl mb-2 font-bold text-center">
            {userType === "business" ? <T k="register.3e792cd3" d={"Create a business account"} /> : <T k="register.a3b02d53" d={"Create a developer account"} hl />}
          </h2>
          {userType === "developer" ? (
            <DeveloperRegistrationForm planId={planId} planName={planName} showPlanBadge={isLocked} onStepChange={setFormStep} />
          ) : (
            <BusinessRegistrationForm planId={planId} planName={planName} showPlanBadge={isLocked} onStepChange={setFormStep} />
          )}
        </div>
      </section>
    </main>
  );
}
