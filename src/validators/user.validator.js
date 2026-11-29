const { z } = require("zod");

// Shared field rules (single source of truth)
const fields = {
    firstName: z.string().trim().min(2).max(50),
    lastName: z.string().trim().max(50),
    age: z.number().int().min(18).max(120),
    gender: z.enum(["male", "female", "other"]),
    skills: z
        .array(z.string().trim().toLowerCase().min(1).max(30))
        .max(10, "You can add at most 10 skills")
        .transform((arr) => [...new Set(arr)]),
    about: z.string().trim().max(500),
    profilePicture: z.string().trim().url(),
    bannerImage: z.string().trim().url(),
};

// POST /signup: required fields + email/password
const signupSchema = z
    .object({
        firstName: fields.firstName,
        lastName: fields.lastName.optional(),
        emailId: z.string().trim().toLowerCase().email(),
                password: z
            .string()
            .min(8)
            .max(100)
            .regex(
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/,
                "Password must include uppercase, lowercase, number, and symbol"
            ),
        age: fields.age.optional(),
        gender: fields.gender.optional(),
        skills: fields.skills.optional(),
        about: fields.about.optional(),
        profilePicture: fields.profilePicture.optional(),
        bannerImage: fields.bannerImage.optional(),
    })
    .strict();

// PATCH /user/:userId: everything optional, no emailId/password
const updateUserSchema = z
    .object(fields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
        message: "Provide at least one field to update",
    });

    


module.exports = { signupSchema, updateUserSchema };