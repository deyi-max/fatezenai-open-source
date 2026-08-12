import { AppShell } from "@/components/app-shell";
import { NatalChartView } from "@/components/chart/natal-chart-view";
import { generateNatalChart } from "@/lib/fortune/generate-natal-chart";

export default function ChartDemoPage() {
  const chart = generateNatalChart({
    birthProfileId: "demo-birth-profile",
    birth: {
      birthDate: "1990-06-15",
      birthTime: "10:30",
      birthTimeUnknown: false,
      birthPlace: "哈尔滨",
      birthPlaceFormatted: "哈尔滨 / Harbin，黑龙江 / Heilongjiang，中国 / China",
      latitude: 45.75,
      longitude: 126.65,
      timezone: "Asia/Shanghai",
      gender: "male",
      focusArea: "career",
    },
  });

  return (
    <AppShell>
      <NatalChartView chart={chart} />
    </AppShell>
  );
}
