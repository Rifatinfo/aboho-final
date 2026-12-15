import bcrypt from "bcrypt";
import { envVars } from "../config/env.js";

export const hashPassword = (password: string) => bcrypt.hash(password, envVars.BCRYPT_SALT_ROUNDS);

export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash);
