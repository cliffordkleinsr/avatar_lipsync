import { Title } from "@solidjs/meta";
import Avatar from "~/components/Avatar";
import Canvas from "~/components/ThreeCanvas/Canvas";

export default function Home() {
	return (
		<main>
			<Title>Lipsync</Title>
			<Canvas>
				<Avatar />
			</Canvas>
		</main>
	);
}
