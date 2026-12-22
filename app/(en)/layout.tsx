import {RootLayout, metadataFor} from '../root-layout';
export const metadata = metadataFor('en');
export default function Layout({children}: {children: React.ReactNode}) { return <RootLayout lang="en">{children}</RootLayout>; }
