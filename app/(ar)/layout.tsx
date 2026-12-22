import {RootLayout, metadataFor} from '../root-layout';
export const metadata = metadataFor('ar');
export default function Layout({children}: {children: React.ReactNode}) { return <RootLayout lang="ar">{children}</RootLayout>; }
