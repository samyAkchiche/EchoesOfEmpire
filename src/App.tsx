import { useEffect, useState } from "react";
import type { PowerCount } from "./types";

export default function App() {
	const [data, setData] = useState<PowerCount[]>([]);

	useEffect(() => {
		fetch("/data/colonies-by-power.json")
			.then((r) => r.json())
			.then(setData);
	}, []);

	return <p>Loaded {data.length} rows</p>;
}