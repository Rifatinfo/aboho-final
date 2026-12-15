// The site <Header /> is rendered by the root layout (src/app/layout.tsx), so it
// is not repeated here.
const CommonLayout = async ({ children }: { children: React.ReactNode }) => {
    return <>{children}</>;
};

export default CommonLayout;
