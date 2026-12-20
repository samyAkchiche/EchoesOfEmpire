import { useEffect, useState } from "react";
import type { PowerCount } from "./types";
import PowerChart from "./components/PowerChart";

export default function App() {
	const [data, setData] = useState<PowerCount[]>([]);

	useEffect(() => {
		fetch("/data/colonies-by-power.json")
			.then((r) => r.json())
			.then(setData);
	}, []);

	return (
		<main style={{ maxWidth: 1000, margin: "0 auto", padding: 24 }}>
			<h1>Echoes of Empire</h1>
			<h2>Territories ruled by each colonial power</h2>
			<PowerChart data={data} />
			<p style={{ fontSize: 14, opacity: 0.7 }}>
				Source: Colonial Dates Dataset (COLDAT), Bastian Becker,
				processed by Our World in Data. Covers 8 European powers and
				overseas colonies only, counted as today's independent states.
				Some colonies are missing from the data.
			</p>
		</main>
	);
}
