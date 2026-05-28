import express from "express";
import cors from "cors";
import morgan from "morgan";
import { notFoundHandler } from "./middlewares/notFound.middleware.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import routes from "./routes/index.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (_req, res) => {
	res.json({
		status: "OK",
		message: "StockFlow API is running",
		timestamp: new Date().toISOString(),
	});
});

app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
