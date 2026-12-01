namespace backend.Models;

public sealed record Car(
    int Id,
    string Make,
    string Model,
    int Year,
    decimal Price,
    string Status);
