import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import session from "express-session";
import type { Express, RequestHandler } from "express";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";

export function getSession() {
    const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
    const pgStore = connectPg(session);
    const sessionStore = new pgStore({
        conString: process.env.DATABASE_URL,
        createTableIfMissing: true,
        ttl: sessionTtl,
        tableName: "sessions",
    });
    return session({
        secret: process.env.SESSION_SECRET!,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            maxAge: sessionTtl,
            sameSite: "lax",
        },
    });
}

export async function setupGoogleAuth(app: Express) {
    app.set("trust proxy", 1);
    app.use(getSession());
    app.use(passport.initialize());
    app.use(passport.session());

    // Check for required Google OAuth credentials
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
        console.warn("Google OAuth credentials not configured. Authentication disabled.");
        return;
    }

    // Configure Google OAuth Strategy
    passport.use(
        new GoogleStrategy(
            {
                clientID: process.env.GOOGLE_CLIENT_ID,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                callbackURL: process.env.NODE_ENV === 'production'
                    ? `${process.env.APP_URL}/api/auth/google/callback`
                    : `http://localhost:${process.env.PORT || 3000}/api/auth/google/callback`,
                scope: ["profile", "email"],
            },
            async (accessToken: string, refreshToken: string, profile: any, done: any) => {
                try {
                    const email = profile.emails?.[0]?.value;
                    const googleId = profile.id;

                    // Check if user exists by googleId or email
                    let user = await storage.getUserByGoogleId(googleId);

                    if (!user && email) {
                        // Check if user exists by email (for migration from other auth)
                        user = await storage.getUserByEmail(email);
                        if (user) {
                            // Link Google ID to existing user
                            await storage.updateUserGoogleId(user.id, googleId);
                        }
                    }

                    if (!user) {
                        // Create new user
                        user = await storage.upsertUser({
                            id: googleId,
                            email: email || null,
                            googleId: googleId,
                            firstName: profile.name?.givenName || null,
                            lastName: profile.name?.familyName || null,
                            profileImageUrl: profile.photos?.[0]?.value || null,
                        });
                    }

                    done(null, user);
                } catch (error) {
                    done(error as Error);
                }
            }
        )
    );

    // Serialize user to session
    passport.serializeUser((user: any, done) => {
        done(null, user.id);
    });

    // Deserialize user from session
    passport.deserializeUser(async (id: string, done) => {
        try {
            const user = await storage.getUser(id);
            done(null, user);
        } catch (error) {
            done(error);
        }
    });

    // Login route - initiates Google OAuth
    app.get("/api/auth/google", passport.authenticate("google"));

    // OAuth callback route
    app.get(
        "/api/auth/google/callback",
        passport.authenticate("google", {
            failureRedirect: "/login?error=auth_failed",
            successRedirect: "/",
        })
    );

    // Logout route
    app.post("/api/auth/logout", (req, res) => {
        req.logout((err) => {
            if (err) {
                return res.status(500).json({ message: "Logout failed" });
            }
            // Destroy the session completely
            req.session.destroy((destroyErr) => {
                if (destroyErr) {
                    console.error("Session destroy error:", destroyErr);
                }
                // Clear the session cookie
                res.clearCookie("connect.sid");
                // Redirect to login page after logout
                res.redirect("/login");
            });
        });
    });

    // Get current user route
    app.get("/api/auth/user", (req, res) => {
        if (req.isAuthenticated() && req.user) {
            res.json(req.user);
        } else {
            res.status(401).json({ message: "Not authenticated" });
        }
    });
}

// Middleware to check if user is authenticated
export const isAuthenticated: RequestHandler = (req, res, next) => {
    if (req.isAuthenticated() && req.user) {
        return next();
    }
    res.status(401).json({ message: "Unauthorized" });
};
