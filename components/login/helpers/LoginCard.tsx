const LoginCard = ({ title, description, children }: LoginCardProps) => (
	<section className="w-full rounded-panel bg-board p-6 shadow-card">
		<h1 className="mb-1 text-h2">{title}</h1>
		<p className="mb-6 text-body text-ink-2">{description}</p>
		{children}
	</section>
);

export default LoginCard;
