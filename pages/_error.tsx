import type { NextPage } from "next";
import Layout from "../components/layout";

interface ErrorProps {
  statusCode: number | null;
}

/** Fallback for server and client errors (404s use pages/404.tsx). */
const ErrorPage: NextPage<ErrorProps> = ({ statusCode }) => (
  <Layout>
    <div className="flex items-center justify-center w-full h-full">
      <h1>{statusCode ? `An error ${statusCode} occurred on server` : "An error occurred on client"}</h1>
    </div>
  </Layout>
);

ErrorPage.getInitialProps = ({ res, err }) => ({
  statusCode: res?.statusCode ?? err?.statusCode ?? null,
});

export default ErrorPage;
