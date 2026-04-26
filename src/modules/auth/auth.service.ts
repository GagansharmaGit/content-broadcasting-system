import { db } from "../../config/db";
import { users } from "../../db/schema/users";
import { eq } from "drizzle-orm";
import { hashPassword, comparePassword } from "../../utils/hash.util";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../utils/jwt.util";
import { ApiError } from "../../common/api-error";
import type { RegisterDto, LoginDto } from "./dto/auth.dto";

export class AuthService {
  async register(dto: RegisterDto) {
    const existing = await db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });

    if (existing) {
      throw ApiError.conflict("Email already registered");
    }

    const passwordHash = await hashPassword(dto.password);

    const [user] = await db
      .insert(users)
      .values({ name: dto.name, email: dto.email, passwordHash, role: dto.role })
      .returning({ id: users.id, name: users.name, email: users.email, role: users.role });

    return user;
  }

  async login(dto: LoginDto) {
    const user = await db.query.users.findFirst({
      where: eq(users.email, dto.email),
    });

    if (!user) {
      throw ApiError.unauthorized("Invalid credentials");
    }

    const valid = await comparePassword(dto.password, user.passwordHash);
    if (!valid) {
      throw ApiError.unauthorized("Invalid credentials");
    }

    const payload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    // Persist refresh token hash in DB
    await db.update(users).set({ refreshToken }).where(eq(users.id, user.id));

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    };
  }

  async refreshTokens(token: string) {
    const payload = verifyRefreshToken(token);

    const user = await db.query.users.findFirst({
      where: eq(users.id, payload.userId),
    });

    if (!user || user.refreshToken !== token) {
      throw ApiError.unauthorized("Refresh token is invalid or reused");
    }

    const newPayload = { userId: user.id, role: user.role };
    const accessToken = signAccessToken(newPayload);
    const refreshToken = signRefreshToken(newPayload);

    // Rotate refresh token
    await db.update(users).set({ refreshToken }).where(eq(users.id, user.id));

    return { accessToken, refreshToken };
  }

  async logout(userId: string) {
    await db.update(users).set({ refreshToken: null }).where(eq(users.id, userId));
  }
}
