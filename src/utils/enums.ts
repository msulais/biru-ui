/** Checks whether `value` matches one of the values in an enum-like object or array. */
export function isValidEnumValue<
	T,
	U extends Record<string | number, any> | readonly (string | number)[]
>(
	value: T,
	enums: U
): value is T & (U extends readonly (infer V)[] ? V : U[keyof U]) {
	return Object
		.values(enums)
		.some(v => v === value)
}