type Props = {
  children: React.ReactNode;
};

async function ClientLayout({ children }: Props) {
  return <>{children}</>;
}

export default ClientLayout;
