import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { PowerCount } from "../types";

export default function PowerChart({ data }: { data: PowerCount[] }) {
	const ref = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!ref.current) return;
		const chart = echarts.init(ref.current);

		const years = [...new Set(data.map((d) => d.year))].sort(
			(a, b) => a - b,
		);
		const powers = [...new Set(data.map((d) => d.power))].sort();

		const series = powers.map((power) => {
			const byYear = new Map(
				data
					.filter((d) => d.power === power)
					.map((d) => [d.year, d.territories]),
			);
			return {
				name: power,
				type: "line" as const,
				showSymbol: false,
				data: years.map((y) => byYear.get(y) ?? 0),
			};
		});

		chart.setOption({
			tooltip: { trugger: "axis" },
			legend: { top: 0 },
			grid: { left: 45, right: 20, top: 50, bottom: 70 },
			xAxis: { type: "category", data: years },
			yAxis: { type: "value", name: "Territories" },
			dataZoom: [{ type: "inside" }, { type: "slider" }],
			series,
		});

		const onResize = () => chart.resize();
		window.addEventListener("resize", onResize);
		return () => {
			window.removeEventListener("resize", onResize);
			chart.dispose();
		};
	}, [data]);

	return <div ref={ref} style={{ width: "100%", height: 480 }}></div>;
}
