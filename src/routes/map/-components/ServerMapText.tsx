import type { ComponentProps, FC } from "react";
import { cn } from "@/lib/utils.ts";

type ServerMapTextProps = {
  scenery: string;
};

export const ServerMapText: FC<ServerMapTextProps & ComponentProps<"div">> = ({ scenery, className, ...props }) => {
  // don't display some map text if everything is included anyway
  if (scenery === "FULL") {
    return null;
  }

  return (
    <div className={cn("w-full max-w-full text-black text-sm wrap-break-word", className)} {...props}>
      <span>Map:&nbsp;</span>
      {scenery === "WARSAW_LODZ_PSARY" && <span>Warsaw - Łódź/Psary</span>}
      {scenery === "WARSAW_LODZ_KRAKOW" && <span>Warsaw - Łódź/Kraków</span>}
      {scenery === "WARSAW_LODZ_KATOWICE" && <span>Warsaw - Łódź/Katowice</span>}
      {scenery === "WARSAW_LODZ_KRAKOW_KATOWICE" && <span>Warsaw - Łódź/Kraków/Katowice</span>}
      {scenery === "WARSAW_KATOWICE_KRAKOW" && <span>Warsaw - Katowice/Kraków</span>}
      {scenery === "KATOWICE_PSARY_KOZLOW" && <span>Katowice - Psary/Kozłów</span>}
      {scenery === "DEBLIN_LUBLIN_CHELM" && <span>Dęblin - Lublin/Chełm</span>}
    </div>
  );
};
